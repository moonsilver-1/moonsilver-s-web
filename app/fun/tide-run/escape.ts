import type { RaceInput, RaceState } from "./race";

type Lane = -1 | 0 | 1;
type Obstacle = "boom" | "beam" | "reef";
type ItemKind = Obstacle | "lantern" | "shield";
export type EscapeAction = "left" | "right" | "jump" | "duck";
export type EscapeItem = {
  kind: ItemKind;
  x: number;
  z: number;
  halfWidth: number;
  done: boolean;
};

export type EscapeBend = {
  z: number;
  direction: -1 | 1;
  done: boolean;
  success: boolean;
};

export type EscapeState = {
  lane: Lane;
  height: number;
  duck: number;
  gap: number;
  lanterns: number;
  score: number;
  shield: boolean;
  level: number;
  items: EscapeItem[];
  bends: EscapeBend[];
  turnWindow: number;
  turnKick: number;
  landingKick: number;
  lastTurnShielded: boolean;
  lastEvent: "lantern" | "shield" | "block" | "hit" | "clear" | "turn" | "wrongTurn" | null;
  eventId: number;
  jumpLeft: number;
  duckLeft: number;
  bonusScore: number;
  generator: { random: number; bendRandom: number; row: number; nextZ: number; nextBendZ: number };
};

export const escapeCruiseSpeed = 31;
const lanes: Lane[] = [-1, 0, 1];
const jumpDuration = 0.98;
const duckDuration = 0.9;
const courseAhead = 460;
const turnSeconds = 1.16;
const laneSpeed = 42;

function random(state: EscapeState, sequence: "random" | "bendRandom" = "random") {
  // Separate seeded streams make scenery and hazards independent of frame timing.
  const generator = state.generator;
  const next = (generator[sequence] + 0x6d2b79f5) >>> 0;
  generator[sequence] = next;
  let value = Math.imul(next ^ (next >>> 15), next | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function add(state: EscapeState, kind: ItemKind, lane: Lane, z: number, halfWidth: number) {
  state.items.push({ kind, x: lane * 8, z, halfWidth, done: false });
}

function extendBends(state: EscapeState, distance: number) {
  const generator = state.generator;
  if (generator.nextBendZ > distance + 720) return;
  state.bends = state.bends.filter(bend => bend.z >= distance - 160);
  while (generator.nextBendZ <= distance + 720) {
    const bends = state.bends;
    const last = bends[bends.length - 1];
    let direction: -1 | 1 = random(state, "bendRandom") < 0.5 ? -1 : 1;
    if (!last) direction = -1;
    else if (last.direction === bends[bends.length - 2]?.direction) direction = last.direction === 1 ? -1 : 1;
    bends.push({ z: generator.nextBendZ, direction, done: false, success: false });
    generator.nextBendZ += 190 + Math.round(75 * random(state, "bendRandom"));
  }
}

function outsideTurnWindow(state: EscapeState, candidate: number) {
  // At peak boost allow enough water to land a jump before a turn, or to change two lanes after it.
  for (const bend of state.bends) {
    if (candidate > bend.z - 95 && candidate < bend.z + 62) candidate = bend.z + 62;
  }
  return candidate;
}

function generateRow(state: EscapeState) {
  const { row, nextZ: z } = state.generator;
  let safeLane: Lane = 0;
  let alternate: Lane = 0;
  if (row < 2) {
    add(state, row === 0 ? "boom" : "beam", 0, z, 12.8);
  } else if (row === 2) {
    safeLane = -1;
    add(state, "reef", 0, z, 3.15);
  } else if (random(state) < 0.2) {
    add(state, random(state) < 0.5 ? "boom" : "beam", 0, z, 12.8);
    safeLane = lanes[Math.floor(random(state) * 3)];
    alternate = safeLane;
  } else {
    // One lane is always clear; a second gives a reward for a well-timed manoeuvre.
    safeLane = lanes[Math.floor(random(state) * 3)];
    const other = lanes.filter(lane => lane !== safeLane);
    const actionIndex = Math.floor(random(state) * 2);
    alternate = other[actionIndex];
    add(state, random(state) < 0.5 ? "boom" : "beam", alternate, z, 3.15);
    add(state, "reef", other[1 - actionIndex], z, 3.15);
  }

  // The first float is visible before the hazard and shows a route into its opening.
  add(state, "lantern", safeLane, z - 27, 1.65);
  add(state, "lantern", safeLane, z - 15, 1.65);
  if (row >= 3) {
    add(state, row % 5 === 3 ? "shield" : "lantern", alternate, z + 8, 1.65);
  }

  const difficulty = Math.min(9, Math.floor(z / 500));
  const spacing = 118 - difficulty * 3.2 + random(state) * 14;
  state.generator.nextZ = row === 0 ? 240 : outsideTurnWindow(state, z + spacing);
  state.generator.row++;
}

function extendCourse(state: EscapeState, distance: number) {
  extendBends(state, distance);
  if (state.generator.nextZ > distance + courseAhead) return;
  state.items = state.items.filter(item => item.z > distance - 36);
  while (state.generator.nextZ <= distance + courseAhead) generateRow(state);
  state.items.sort((a, b) => a.z - b.z);
}

export function createEscape(seed: number): EscapeState {
  const state: EscapeState = {
    lane: 0, height: 0, duck: 0, gap: 40, lanterns: 0, score: 0,
    shield: false, level: 1, items: [], bends: [], lastEvent: null, eventId: 0,
    turnWindow: escapeCruiseSpeed * turnSeconds, turnKick: 0, landingKick: 0, lastTurnShielded: false,
    jumpLeft: 0, duckLeft: 0, bonusScore: 0,
    generator: { random: seed >>> 0, bendRandom: (seed ^ 0x67bf3189) >>> 0, row: 0, nextZ: 80, nextBendZ: 150 },
  };
  extendCourse(state, 0);
  return state;
}

/** Call once per key press, button press or swipe. Holding a key is handled by the input layer. */
export function actEscape(race: RaceState, action: EscapeAction): void {
  const state = race.escape;
  if (race.phase !== "running" || !state) return;
  if (action === "left" || action === "right") {
    const direction = action === "left" ? -1 : 1;
    const bend = state.bends.find(bend => !bend.done && bend.z >= race.distance);
    if (bend && bend.z - race.distance <= state.turnWindow) {
      // A wrong early input leaves the helm open until the player reaches the bend.
      if (direction === bend.direction) {
        bend.done = true;
        bend.success = true;
        state.turnKick = direction;
        state.lastTurnShielded = false;
        state.bonusScore += 60;
        state.score = Math.floor(race.distance) + state.bonusScore;
        state.gap = Math.min(60, state.gap + 3.5);
        event(state, "turn");
      }
      return;
    }
    state.lane = Math.max(-1, Math.min(1, state.lane + direction)) as Lane;
  } else if (action === "jump" && state.jumpLeft <= 0 && state.duckLeft < 0.18) {
    state.duckLeft = 0;
    state.jumpLeft = jumpDuration;
  } else if (action === "duck" && state.duckLeft <= 0 && state.jumpLeft < 0.12) {
    if (state.jumpLeft > 0) state.landingKick = 1;
    state.jumpLeft = 0;
    state.duckLeft = duckDuration;
  }
}

function event(state: EscapeState, type: NonNullable<EscapeState["lastEvent"]>) {
  state.lastEvent = type;
  state.eventId++;
}

function pickup(race: RaceState, state: EscapeState, item: EscapeItem) {
  if (item.kind === "shield") {
    state.shield = true;
    event(state, "shield");
  } else {
    state.lanterns++;
    state.bonusScore += 25;
    race.charge = Math.min(1, race.charge + 0.08);
    state.gap = Math.min(60, state.gap + 0.55);
    event(state, "lantern");
  }
}

function resolveRow(race: RaceState, state: EscapeState, hit: boolean) {
  if (!hit) {
    state.bonusScore += 40;
    state.gap = Math.min(60, state.gap + 2.5);
    race.cleared++;
    race.combo++;
    event(state, "clear");
  } else {
    const blocked = takeHit(race, state);
    event(state, blocked ? "block" : "hit");
  }
}

function takeHit(race: RaceState, state: EscapeState) {
  if (state.shield) {
    state.shield = false;
    race.hitFlash = 0.4;
    return true;
  }
  state.gap = Math.max(0, state.gap - 16);
  race.hitFlash = 1;
  race.speed *= 0.7;
  race.combo = 0;
  return false;
}

function passBends(race: RaceState, state: EscapeState) {
  for (const bend of state.bends) {
    if (bend.z > race.distance) break;
    if (bend.done) continue;
    bend.done = true;
    state.lastTurnShielded = takeHit(race, state);
    if (!state.lastTurnShielded) state.lane = bend.direction === -1 ? 1 : -1;
    event(state, "wrongTurn");
  }
}

function crossItems(race: RaceState, state: EscapeState, oldZ: number, oldX: number) {
  for (let i = 0; i < state.items.length; i++) {
    const item = state.items[i];
    if (item.z > race.distance) break;
    if (item.done) continue;
    const t = (item.z - oldZ) / (race.distance - oldZ);
    const x = oldX + (race.x - oldX) * t;
    item.done = true;
    if (item.kind === "lantern" || item.kind === "shield") {
      if (Math.abs(item.x - x) <= item.halfWidth) pickup(race, state, item);
      continue;
    }

    // Members of one row share a crossing plane, including when the boat passes between them.
    let hit = false;
    let obstacle = item;
    for (;;) {
      obstacle.done = true;
      if (Math.abs(obstacle.x - x) <= obstacle.halfWidth + 0.48) {
        hit ||= obstacle.kind === "reef"
          || (obstacle.kind === "boom" && state.height < 0.9)
          || (obstacle.kind === "beam" && state.duck < 0.55);
      }
      if (state.items[i + 1]?.z !== item.z) break;
      obstacle = state.items[++i];
    }
    resolveRow(race, state, hit);
  }
}

export function advanceEscape(race: RaceState, state: EscapeState, input: RaceInput, dt: number) {
  const oldX = race.x;
  const oldZ = race.distance;
  state.level = 1 + Math.floor(oldZ / 500);
  const difficulty = Math.min(9, state.level - 1);
  race.boosting = input.boost && race.charge > (race.boosting ? 0 : 0.08);
  if (race.boosting) race.charge = Math.max(0, race.charge - 0.115 * dt);
  const targetSpeed = escapeCruiseSpeed + difficulty * (12 / 9) + (race.boosting ? 12 : 0);
  race.speed += (targetSpeed - race.speed) * (1 - Math.exp(-4 * dt));
  const laneStep = Math.max(-laneSpeed * dt, Math.min(laneSpeed * dt, state.lane * 8 - race.x));
  race.x += laneStep;
  race.steer += (laneStep / (laneSpeed * dt) - race.steer) * (1 - Math.exp(-14 * dt));
  race.distance += race.speed * dt;
  race.elapsed += dt;
  race.hitFlash = Math.max(0, race.hitFlash - 1.6 * dt);

  state.turnKick *= Math.exp(-2.7 * dt);
  state.landingKick = Math.max(0, state.landingKick - 3.1 * dt);
  const jumping = state.jumpLeft > 0;
  state.jumpLeft = Math.max(0, state.jumpLeft - dt);
  if (jumping && state.jumpLeft === 0) state.landingKick = 1;
  state.duckLeft = Math.max(0, state.duckLeft - dt);
  const jump = state.jumpLeft / jumpDuration;
  state.height = 2.4 * 4 * jump * (1 - jump);
  state.duck = Math.max(0, Math.min(1, state.duckLeft / 0.15, (duckDuration - state.duckLeft) / 0.13));

  const tideSpeed = 0.7 + 0.16 * difficulty;
  state.gap = Math.max(0, Math.min(60, state.gap + ((race.boosting ? 2.55 : 0) - tideSpeed) * dt));
  if (state.gap > 0) {
    crossItems(race, state, oldZ, oldX);
    passBends(race, state);
  }
  state.turnWindow = race.speed * turnSeconds;
  state.score = Math.floor(race.distance) + state.bonusScore;
  if (state.gap <= 0) {
    race.phase = "finished";
    race.boosting = false;
    return;
  }
  extendCourse(state, race.distance);
}
