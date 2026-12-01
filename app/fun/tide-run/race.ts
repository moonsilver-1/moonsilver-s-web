import { advanceEscape, createEscape, escapeCruiseSpeed, type EscapeState } from "./escape";

export type RaceMode = "trial" | "escape";
export type RaceInput = { steer: number; boost: boolean };

export type RaceState = {
  mode: RaceMode;
  cameraShake: boolean;
  escape: EscapeState | null;
  phase: "ready" | "running" | "paused" | "finished";
  x: number;
  distance: number;
  length: number;
  speed: number;
  elapsed: number;
  penalty: number;
  charge: number;
  steer: number;
  boosting: boolean;
  hitFlash: number;
  cleared: number;
  combo: number;
  lastEvent: "gate" | "miss" | "rock" | null;
  eventId: number;
  gates: { x: number; z: number; width: number; passed: boolean; hit: boolean }[];
  rocks: { x: number; z: number; radius: number; struck: boolean }[];
  ghost: { x: number; distance: number } | null;
};

const gateCenters = [0, -4, 4, 7, -2, -7, 1, 6, -5, -8, 4, 8, -1, -6, 2];
const cruiseSpeed = 20;
const boostSpeed = 32;
const hullRadius = 0.52;

export function createRace(mode: RaceMode = "trial", seed = 0x43524956): RaceState {
  const gates = mode === "escape" ? [] : gateCenters.map((x, i) => ({
    x, z: 84 + i * 94, width: i < 4 ? 3.5 : 2.9, passed: false, hit: false,
  }));

  // Leave the inside of each bend clear. A second outcrop makes the late turns narrower.
  const rocks: RaceState["rocks"] = [];
  for (let i = 1; i < gates.length; i++) {
    const from = gates[i - 1], to = gates[i];
    const middle = (from.x + to.x) / 2;
    const side = middle > 0 ? -1 : 1;
    rocks.push({
      x: middle + side * (3.4 + (i % 3) * 0.8),
      z: from.z + 47, radius: 1.05 + (i % 3) * 0.18, struck: false,
    });
    if (i % 3 === 0) {
      rocks.push({
        x: Math.max(-11.4, Math.min(11.4, to.x - side * 4.8)),
        z: to.z - 18, radius: 0.92, struck: false,
      });
    }
  }

  return {
    mode, cameraShake: true, escape: mode === "escape" ? createEscape(seed) : null,
    phase: "ready", x: 0, distance: 0, length: mode === "escape" ? Infinity : 1480,
    speed: mode === "escape" ? escapeCruiseSpeed : cruiseSpeed,
    elapsed: 0, penalty: 0, charge: 0.65, steer: 0, boosting: false, hitFlash: 0,
    cleared: 0, combo: 0, lastEvent: null, eventId: 0, gates, rocks, ghost: null,
  };
}

function emit(state: RaceState, event: NonNullable<RaceState["lastEvent"]>) {
  state.lastEvent = event;
  state.eventId++;
  if (event === "gate") {
    state.cleared++;
    state.combo++;
    state.charge = Math.min(1, state.charge + 0.18);
  } else {
    state.combo = 0;
    state.penalty += event === "miss" ? 2 : 3;
    state.hitFlash = event === "miss" ? 0.5 : 1;
    if (event === "rock") state.speed *= 0.6;
  }
}

function advance(state: RaceState, input: RaceInput, dt: number) {
  const targetSteer = Math.max(-1, Math.min(1, input.steer));
  state.steer += (targetSteer - state.steer) * (1 - Math.exp(-5.8 * dt));
  state.boosting = input.boost && state.charge > (state.boosting ? 0 : 0.07);
  const targetSpeed = state.boosting ? boostSpeed : cruiseSpeed;
  state.speed += (targetSpeed - state.speed) * (1 - Math.exp(-2 * dt));
  const time = Math.min(dt, (state.length - state.distance) / state.speed);
  state.charge = Math.max(0, state.charge - (state.boosting ? 0.112 * time : 0));
  state.hitFlash = Math.max(0, state.hitFlash - 1.7 * time);

  const previousX = state.x;
  const previousZ = state.distance;
  const dz = state.speed * time;
  state.elapsed += time;
  state.x = Math.max(-12, Math.min(12, state.x + state.steer * 9.25 * time));
  state.distance = Math.min(state.length, previousZ + dz);
  const dx = state.x - previousX;

  for (const gate of state.gates) {
    if (gate.passed || gate.z > state.distance) continue;
    gate.passed = true;
    const crossingX = previousX + dx * ((gate.z - previousZ) / dz);
    gate.hit = Math.abs(crossingX - gate.x) + hullRadius <= gate.width;
    emit(state, gate.hit ? "gate" : "miss");
  }
  for (const rock of state.rocks) {
    const clearance = rock.radius + hullRadius;
    if (rock.struck || rock.z < previousZ - clearance || rock.z > state.distance + clearance) continue;
    // Sweep the hull through the frame so the same rock scores once, even at full boost.
    const t = Math.max(0, Math.min(1, ((rock.x - previousX) * dx + (rock.z - previousZ) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(previousX + t * dx - rock.x, previousZ + t * dz - rock.z) <= clearance) {
      rock.struck = true;
      emit(state, "rock");
    }
  }
  if (state.distance >= state.length - 1e-8) {
    state.distance = state.length;
    state.phase = "finished";
    state.boosting = false;
  }
}

/** Time is in seconds. Integrate at short intervals across desktop and mobile refresh rates. */
export function stepRace(state: RaceState, input: RaceInput, dt: number): void {
  if (state.phase !== "running" || !Number.isFinite(dt) || dt <= 0) return;
  let remaining = Math.min(dt, 0.25);
  while (remaining > 1e-8 && state.phase === "running") {
    const step = Math.min(remaining, 1 / 120);
    if (state.escape) advanceEscape(state, state.escape, input, step);
    else advance(state, input, step);
    remaining -= step;
  }
}
