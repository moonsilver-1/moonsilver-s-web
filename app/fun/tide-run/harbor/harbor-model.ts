export const MAP_BOUND = 90;
export const MAX_SPEED = 18;
export const BOAT_CAPACITY = 2;
export const PICKUP_RADIUS = 6;
export const PICKUP_SPEED = 4;
export const DOCK_SPEED = 5;
export const VISUAL_RANGE = 14;
export const SCAN_DURATION = 4.5;
export const SCAN_COOLDOWN = 8;
export const FULL_TIME = 90;
export const SHORT_TIME = 45;
export const HULL_RADIUS = 1.6;
export const ROCK_PENALTY = 3;

type Position = { x: number; z: number };
type Circle = Position & { radius: number };
export type HarborTarget = Position & {
  id: number;
  status: "waiting" | "aboard" | "saved";
};

export type HarborInput = { steer: number; throttle: number; brake: boolean };
export type HarborState = Position & {
  phase: "ready" | "running" | "paused" | "won" | "lost";
  heading: number;
  speed: number;
  steer: number;
  timeLeft: number;
  elapsed: number;
  aboard: number;
  saved: number;
  goal: number;
  targets: HarborTarget[];
  rocks: Circle[];
  dock: Circle;
  scanLeft: number;
  scanCooldown: number;
  hitFlash: number;
  event: "pickup" | "deliver" | "rock" | "ping" | null;
  eventId: number;
  contactRock: number | null;
};

// Each cluster leaves a navigable channel between neighbouring reefs.
const shoals = [
  [-47, 45, 5], [56, 44, 6], [2, -2, 6], [-23, -28, 5], [22, -52, 8],
  [-71, -20, 7], [72, -33, 6], [-52, -71, 7], [18, 25, 4], [46, 5, 4],
];

function generator(seed: number) {
  let cursor = seed >>> 0;
  return () => {
    cursor = (cursor + 0x6d2b79f5) >>> 0;
    let bits = Math.imul(cursor ^ (cursor >>> 15), cursor | 1);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
    return ((bits ^ (bits >>> 14)) >>> 0) / 4294967296;
  };
}

function distance(a: Position, b: Position) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function createHarbor(seed = 0x48415242, short = false): HarborState {
  const next = generator(seed);
  const dock = { x: 0, z: 64, radius: 10 };
  const side = next() < 0.5 ? -1 : 1;
  const signals = [
    { x: 12 * next() - 6, z: 25 + 9 * next() },
    { x: side * (45 + 15 * next()), z: -4 - 11 * next() },
    { x: -side * (46 + 12 * next()), z: -36 - 16 * next() },
  ];
  const targets: HarborTarget[] = signals.slice(0, short ? 1 : 3)
    .map((position, index) => ({ ...position, id: index + 1, status: "waiting" }));
  const rocks = shoals.map(([x, z, radius]) => ({
    x: x + (next() - 0.5) * 7, z: z + (next() - 0.5) * 7, radius: radius + next(),
  })).filter(rock => signals.every(signal => distance(signal, rock) > rock.radius + PICKUP_RADIUS + HULL_RADIUS + 2));

  return {
    phase: "ready", x: 0, z: 63, heading: 0, speed: 0, steer: 0,
    timeLeft: short ? SHORT_TIME : FULL_TIME, elapsed: 0, aboard: 0, saved: 0,
    goal: targets.length, targets, rocks, dock, scanLeft: 0, scanCooldown: 0,
    hitFlash: 0, event: null, eventId: 0, contactRock: null,
  };
}

export function isTargetVisible(state: HarborState, target: HarborTarget) {
  return target.status === "waiting" && (state.scanLeft > 0 || distance(state, target) <= VISUAL_RANGE);
}

function emit(state: HarborState, event: NonNullable<HarborState["event"]>) {
  state.event = event;
  state.eventId++;
}

export function pingHarbor(state: HarborState): void {
  if (state.phase !== "running" || state.scanCooldown > 0) return;
  state.scanLeft = SCAN_DURATION;
  state.scanCooldown = SCAN_COOLDOWN;
  emit(state, "ping");
}

function stick(value: number) {
  return Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
}

function countdown(value: number, dt: number) {
  return value <= dt + 1e-9 ? 0 : value - dt;
}

function move(state: HarborState, input: HarborInput, dt: number) {
  const throttle = stick(input.throttle);
  if (input.brake) {
    state.speed = Math.sign(state.speed) * Math.max(0, Math.abs(state.speed) - 26 * dt);
  } else if (throttle === 0) {
    state.speed *= Math.exp(-0.65 * dt);
  } else {
    const target = throttle * (throttle > 0 ? MAX_SPEED : 6);
    state.speed += (target - state.speed) * (1 - Math.exp(-1.4 * dt));
  }
  if (Math.abs(state.speed) < 0.015) state.speed = 0;

  state.steer += (stick(input.steer) - state.steer) * (1 - Math.exp(-12 * dt));
  const turnRate = 2.45 - 1.15 * Math.min(1, Math.abs(state.speed) / MAX_SPEED);
  state.heading += state.steer * turnRate * dt;
  if (state.heading > Math.PI) state.heading -= 2 * Math.PI;
  if (state.heading < -Math.PI) state.heading += 2 * Math.PI;
  const x = state.x + Math.sin(state.heading) * state.speed * dt;
  const z = state.z - Math.cos(state.heading) * state.speed * dt;
  const limit = MAP_BOUND - HULL_RADIUS;
  state.x = Math.max(-limit, Math.min(limit, x));
  state.z = Math.max(-limit, Math.min(limit, z));
  if (state.x !== x || state.z !== z) state.speed *= Math.exp(-6 * dt);
}

function touchRocks(state: HarborState) {
  if (state.contactRock !== null) {
    const previous = state.rocks[state.contactRock];
    if (!previous || distance(state, previous) > previous.radius + HULL_RADIUS + 1.2) {
      state.contactRock = null;
    }
  }
  for (let index = 0; index < state.rocks.length; index++) {
    const rock = state.rocks[index];
    const clearance = rock.radius + HULL_RADIUS;
    const range = distance(state, rock);
    if (range >= clearance) continue;
    const nx = range > 1e-8 ? (state.x - rock.x) / range : -Math.sin(state.heading);
    const nz = range > 1e-8 ? (state.z - rock.z) / range : Math.cos(state.heading);
    state.x = rock.x + nx * (clearance + 0.001);
    state.z = rock.z + nz * (clearance + 0.001);

    // Only the first impact of a scrape costs time. Reverse or turn alongside the reef to leave.
    const approaching = (Math.sin(state.heading) * nx - Math.cos(state.heading) * nz) * state.speed < 0;
    if (approaching) {
      if (state.contactRock !== index && Math.abs(state.speed) > 2.5) {
        state.timeLeft = Math.max(0, state.timeLeft - ROCK_PENALTY);
        state.hitFlash = 1;
        emit(state, "rock");
      }
      state.speed *= 0.32;
    }
    state.contactRock = index;
  }
}

function serviceBoat(state: HarborState) {
  const speed = Math.abs(state.speed);
  if (state.aboard > 0 && speed <= DOCK_SPEED && distance(state, state.dock) <= state.dock.radius) {
    for (const target of state.targets) if (target.status === "aboard") target.status = "saved";
    state.saved += state.aboard;
    state.aboard = 0;
    emit(state, "deliver");
    if (state.saved === state.goal) state.phase = "won";
  } else if (state.aboard < BOAT_CAPACITY && speed <= PICKUP_SPEED) {
    const target = state.targets.find(target => target.status === "waiting" && distance(state, target) <= PICKUP_RADIUS);
    if (target) {
      target.status = "aboard";
      state.aboard++;
      emit(state, "pickup");
    }
  }
}

/** Simulate in seconds. Heading zero points north (negative z) and positive steering turns east. */
export function stepHarbor(state: HarborState, input: HarborInput, dt: number): void {
  if (state.phase !== "running" || !Number.isFinite(dt) || dt <= 0) return;
  let remaining = Math.min(dt, state.timeLeft);
  while (remaining > 1e-9 && state.phase === "running") {
    const step = Math.min(remaining, state.timeLeft, 1 / 120);
    state.elapsed += step;
    state.timeLeft = countdown(state.timeLeft, step);
    state.scanLeft = countdown(state.scanLeft, step);
    state.scanCooldown = countdown(state.scanCooldown, step);
    state.hitFlash = countdown(state.hitFlash, 1.7 * step);
    move(state, input, step);
    touchRocks(state);
    if (state.timeLeft > 0) serviceBoat(state);
    else state.phase = "lost";
    remaining -= step;
  }
}
