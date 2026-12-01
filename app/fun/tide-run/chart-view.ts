import type { RaceState } from "./race";
import type { EscapeItem } from "./escape";
import { createChartCourse } from "./chart-course";
type Point = {
  x: number;
  y: number;
};
const red = "#fb804f", aqua = "#73efe0", gold = "#ffbd71", chalk = "#f2e3c5";
const TAU = Math.PI * 2;
/** Engraved river chart. Everything in the channel is projected from the simulation's metres. */
export function createChartView(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx)
    throw new Error("The navigation chart needs a 2D canvas");
  const pen = ctx;
  const course = createChartCourse();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let w = 0, h = 0, ratio = 0;
  let sky: CanvasGradient, water: CanvasGradient;
  const horizon = 0.17, hullY = 0.78, sight = 140;
  let distance = 0;
  const reach = (z: number) => (z - distance) / sight;

  function scale(z: number) {
    return Math.min(w / 34, h / 16) * Math.max(0.24, 1 - 0.55 * reach(z));
  }

  function position(x: number, z: number): Point {
    const p = course.point(x, z, w, scale(z));
    const t = Math.max(-0.43, reach(p.z));
    const depth = (1.65 * t) / (1 + 0.65 * t);
    return { x: p.x, y: h * (hullY - (hullY - horizon) * depth) };
  }

  function path(points: Point[], color: string | CanvasGradient, fill = false, width = 1) {
    pen.beginPath();
    pen.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++)
      pen.lineTo(points[i].x, points[i].y);
    if (fill) {
      pen.closePath();
      pen.fillStyle = color;
      pen.fill();
    }
    else {
      pen.lineWidth = width;
      pen.strokeStyle = color;
      pen.stroke();
    }
  }

  function resize() {
    const nextW = canvas.clientWidth, nextH = canvas.clientHeight;
    const nextRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    if (nextW === w && nextH === h && nextRatio === ratio)
      return;
    w = nextW;
    h = nextH;
    ratio = nextRatio;
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    sky = pen.createLinearGradient(0, 0, 0, h * horizon);
    sky.addColorStop(0, "#212b49");
    sky.addColorStop(1, "#696b80");
    water = pen.createLinearGradient(0, h * horizon, 0, h);
    water.addColorStop(0, "#516c7a");
    water.addColorStop(0.55, "#294b60");
    water.addColorStop(1, "#152e43");
  }

  function backdrop(time: number) {
    pen.fillStyle = sky;
    pen.fillRect(0, 0, w, h * horizon + 2);
    const moon = Math.max(6, Math.min(w, h) * 0.029);
    pen.fillStyle = "#e7dcbb";
    pen.beginPath();
    pen.arc(w * 0.75, h * 0.085, moon, 0, TAU);
    pen.fill();
    pen.fillStyle = "#d2c7a4";
    pen.beginPath();
    pen.arc(w * 0.75 - moon * 0.27, h * 0.085 + moon * 0.16, moon * 0.15, 0, TAU);
    pen.fill();
    pen.fillStyle = "rgba(251,234,196,.58)";
    for (let i = 0; i < 39; i++) {
      const x = ((i * 0.618 + 0.07) % 1) * w, y = ((i * 0.411 + 0.02) % 1) * h * horizon;
      pen.fillRect(x, y, i % 6 === 0 ? 1.6 : 1, 1);
    }
    for (let k = 0; k < 2; k++) {
      const ridge: Point[] = [{ x: 0, y: h * horizon + 2 }];
      for (let i = 0; i <= 64; i++) {
        const x = i * w / 64, a = i * 0.26 + k * 3;
        ridge.push({ x, y: h * (horizon - 0.018 - 0.011 * Math.sin(a + 1) - 0.016 * Math.abs(Math.sin(a * 0.7 + k)) - 0.009 * Math.cos(a * 2.1)) + k * h * 0.022 });
      }
      ridge.push({ x: w, y: h * horizon + 2 });
      path(ridge, k ? "#263b4a" : "#3d505d", true);
    }
    pen.fillStyle = water;
    pen.fillRect(0, h * horizon, w, h * (1 - horizon));
    pen.strokeStyle = "rgba(219,218,196,.24)";
    pen.lineWidth = .8;
    pen.beginPath();
    for (let i = 0; i < 13; i++) {
      const y = h * (horizon + .006 + i * .0022), x = w * .75 + Math.sin(i * 2.4 + time * .24) * moon * .56;
      pen.moveTo(x - moon * (1 - i / 22), y);
      pen.lineTo(x + moon * (1 - i / 22), y);
    }
    pen.stroke();
  }

  function bankX(side: number, z: number) {
    return side * (13.9 + 0.62 * Math.sin(z * .053 + side) + 0.43 * Math.sin(z * .11));
  }

  function banks(side: number) {
    const points: Point[] = [];
    let far = distance + sight;
    // Each bank crosses the horizon at a different station while it turns.
    for (let i = 0; i < 3; i++) {
      const projected = course.point(bankX(side, far), far, w, scale(far));
      far += distance + sight - projected.z;
    }
    for (let i = 0; i <= 42; i++) {
      const z = far - (far - distance + 41) * i / 42;
      points.push(position(bankX(side, z), z));
    }
    points[0].y = h * horizon;
    const edge = side < 0 ? 0 : w;
    path([...points, { x: edge, y: h * 1.3 }, { x: edge, y: h * horizon }], "#1c353e", true);
    path(points, "#819088", false, 1.05);
    for (let i = 1; i <= 3; i++) {
      const coast = points.map((p, j) => ({ x: p.x + side * (2.7 + i * i) * (.22 + j / 20), y: p.y + Math.sin(j * .54 + i) * 1.6 }));
      path(coast, i === 2 ? "#365052" : "#2b4549");
    }
  }

  function ripples(time: number) {
    const base = Math.floor(distance / 5);
    pen.lineWidth = .8;
    for (let i = base - 7; i < base + 28; i++) {
      const z = i * 5;
      const alpha = .13 + .13 * (1 - Math.min(1, Math.max(0, reach(z))));
      pen.strokeStyle = `rgba(167,194,195,${alpha})`;
      pen.beginPath();
      for (let j = 0; j < 4; j++) {
        const x = Math.sin(i * 16.37 + j * 6.84) * 11.5;
        const p = position(x, z + .6 * Math.sin(i + j + time * .6));
        const length = scale(z) * (.19 + .37 * Math.abs(Math.cos(i * .78 + j)));
        pen.moveTo(p.x - length, p.y);
        pen.quadraticCurveTo(p.x, p.y - 1, p.x + length, p.y);
      }
      pen.stroke();
    }
  }

  function buoy(x: number, z: number, color: string, active: boolean, time: number) {
    const p = position(x, z), s = Math.max(4, scale(z) * .48);
    pen.save();
    pen.translate(p.x, p.y);
    pen.fillStyle = "rgba(8,24,34,.38)";
    pen.beginPath();
    pen.ellipse(0, 1, s * .81, s * .26, 0, 0, TAU);
    pen.fill();
    path([{ x: -s * .67, y: 0 }, { x: -s * .4, y: -s * .69 }, { x: s * .4, y: -s * .69 }, { x: s * .67, y: 0 }], color, true);
    pen.strokeStyle = chalk;
    pen.lineWidth = Math.max(1, s * .14);
    pen.beginPath();
    pen.moveTo(0, -s * .66);
    pen.lineTo(0, -s * 1.8);
    pen.stroke();
    pen.fillStyle = color;
    pen.shadowColor = color;
    pen.shadowBlur = active ? 5 + 3 * (1 + Math.sin(time * 3)) : 0;
    pen.beginPath();
    pen.arc(0, -s * 1.8, s * .27, 0, TAU);
    pen.fill();
    pen.restore();
  }

  function gate(g: RaceState["gates"][number], next: boolean, time: number) {
    const a = position(g.x - g.width, g.z), b = position(g.x + g.width, g.z);
    pen.save();
    pen.globalAlpha = g.passed ? .48 : 1;
    pen.setLineDash([4, 5]);
    path([a, b], next ? "rgba(254,225,158,.65)" : "rgba(225,217,190,.3)");
    pen.setLineDash([]);
    buoy(g.x - g.width, g.z, aqua, next, time);
    buoy(g.x + g.width, g.z, gold, next, time);
    pen.restore();
  }

  function rock(r: RaceState["rocks"][number]) {
    const p = position(r.x, r.z), s = r.radius * scale(r.z);
    const front = position(r.x, r.z - r.radius);
    const base = Math.max(1, front.y - p.y);
    const shape = [{ x: -1, y: 0 }, { x: -.68, y: -.40 }, { x: -.12, y: -.60 }, { x: .51, y: -.37 }, { x: 1, y: -.04 }, { x: .48, y: .08 }, { x: -.6, y: .1 }];
    pen.save();
    pen.translate(p.x, p.y);
    pen.fillStyle = "rgba(192,211,202,.48)";
    pen.beginPath();
    pen.ellipse(0, base * .18, s * 1.11, base * 1.1 + 1, 0, 0, TAU);
    pen.fill();
    path(shape.map(v => ({ x: v.x * s, y: v.y * s })), r.struck ? "#765449" : "#1e303d", true);
    path([{ x: -s * .68, y: -s * .4 }, { x: -s * .12, y: -s * .6 }, { x: s * .22, y: -s * .27 }, { x: -s * .24, y: -s * .4 }], "#687878", true);
    pen.restore();
  }

  function laneDividers() {
    pen.strokeStyle = "rgba(208,224,208,.37)";
    pen.lineWidth = 1.2;
    pen.beginPath();
    const first = Math.floor((distance - 36) / 12) * 12;
    for (const x of [-4, 4]) {
      for (let z = first; z < distance + sight - 4; z += 12) {
        const a = position(x, z), b = position(x, z + 4);
        pen.moveTo(a.x, a.y);
        pen.lineTo(b.x, b.y);
      }
    }
    pen.stroke();
  }

  function fastWater(state: RaceState) {
    const stretch = Math.max(0, Math.min(1, (state.speed - 20) / 30));
    pen.lineWidth = state.boosting ? 1.55 : 1;
    pen.strokeStyle = state.boosting ? "rgba(170,233,224,.63)" : "rgba(167,213,211,.32)";
    pen.beginPath();
    const first = Math.floor((distance - 30) / 9);
    for (let i = first; i < first + 18; i++) {
      const x = (i % 2 === 0 ? -1 : 1) * (6.2 + 5.6 * Math.abs(Math.sin(i * 5.7)));
      const z = i * 9, length = 1.4 + stretch * 3 + (state.boosting ? 3 : 0);
      const a = position(x, z), b = position(x, z - length);
      pen.moveTo(a.x, a.y);
      pen.lineTo(b.x, b.y);
    }
    pen.stroke();
  }

  function turnSign(z: number, direction: number, active: boolean, success: boolean) {
    const p = position(-direction * 12.1, z);
    const unit = scale(z), size = Math.min(20, Math.max(8, unit * .85));
    pen.save();
    pen.translate(p.x, p.y);
    pen.scale(size, size);
    pen.strokeStyle = "#dbd5b9";
    pen.lineWidth = .18;
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.lineTo(0, -2.4);
    pen.stroke();
    pen.translate(0, -2.35);
    pen.fillStyle = success ? "#27666c" : active ? "#9c5036" : "#263d50";
    pen.fillRect(-1.44, -.78, 2.88, 1.56);
    pen.strokeStyle = success ? aqua : active ? "#ffdeb0" : "#d8be8b";
    pen.lineWidth = .12;
    pen.strokeRect(-1.44, -.78, 2.88, 1.56);
    pen.scale(direction, 1);
    pen.lineJoin = "round";
    for (const x of [-.58, .35]) {
      path([{ x: x - .22, y: -.46 }, { x: x + .27, y: 0 }, { x: x - .22, y: .46 }], "#fff1c5", false, .27);
    }
    pen.restore();
  }

  function wave(gap: number, time: number) {
    const z = distance - gap;
    const unit = scale(z);
    if (position(0, z).y - unit * 1.2 > h) return;
    const left = bankX(-1, z), right = bankX(1, z);
    const crest: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const x = left + (right - left) * i / 48;
      const curl = Math.sin(x * 1.6 + time * 3.1);
      const p = position(x, z + .42 * Math.cos(x * .72 + time));
      crest.push({ x: p.x, y: p.y - unit * (.70 + .18 * curl + .07 * Math.sin(i * 2.4)) });
    }
    const trailingBanks: Point[][] = [[], []];
    for (let i = 0; i <= 8; i++) {
      const behind = z - (42 - gap) * i / 8;
      trailingBanks[0].push(position(bankX(1, behind), behind));
      trailingBanks[1].push(position(bankX(-1, behind), behind));
    }
    const crestY = crest[24].y;
    const swell = pen.createLinearGradient(0, crestY, 0, Math.max(h, crestY + 1));
    swell.addColorStop(0, "#548e94");
    swell.addColorStop(.30, "#386a78");
    swell.addColorStop(1, "#23455a");
    path([...crest, ...trailingBanks[0], ...trailingBanks[1].reverse()], swell, true);
    path(crest, "#b9eee0", false, Math.max(2, unit * .18));
    for (let i = 1; i < crest.length - 3; i += 3) {
      const foam = crest.slice(i, i + 3).map(p => ({ x: p.x, y: p.y + unit * (.34 + .17 * Math.cos(i + time)) }));
      path(foam, "#82c9c1", false, Math.max(1.5, unit * .1));
      const depth = unit * (1.2 + .9 * Math.sin(i * 2.4 + time * .8));
      path(foam.map(p => ({ x: p.x, y: p.y + depth })), "rgba(148,203,201,.35)", false, Math.max(1, unit * .06));
    }
  }

  function escapeItem(item: EscapeItem) {
    const { kind, x, z, halfWidth } = item;
    const unit = scale(z), p = position(x, z);
    const left = position(x - halfWidth, z), right = position(x + halfWidth, z);
    const half = Math.hypot(right.x - left.x, right.y - left.y) / 2;
    pen.save();
    pen.translate(p.x, p.y);
    if (kind === "beam" || kind === "boom" || kind === "reef") {
      pen.rotate(Math.atan2(right.y - left.y, right.x - left.x));
    }
    if (kind === "boom") {
      // The edge of the timber is the edge checked by the simulation.
      const logHeight = Math.max(2, unit * .32);
      pen.fillStyle = "#352e30";
      pen.fillRect(-half, -logHeight * 2, half * 2, logHeight * 2.5);
      for (let i = 0; i < 2; i++) {
        const y = (i - 1.9) * logHeight;
        pen.fillStyle = i === 0 ? "#dba26a" : "#ae7052";
        pen.fillRect(-half, y, half * 2, logHeight * .86);
      }
      pen.fillStyle = "#f1d8a6";
      for (const side of [-1, 1]) pen.fillRect(side * half * .76 - 1, -logHeight * 2.1, Math.max(2, unit * .14), logHeight * 2.48);
    } else if (kind === "beam") {
      const clearance = 1.15 * unit, thickness = Math.max(2, unit * .27);
      pen.fillStyle = "#273d49";
      for (const side of [-1, 1]) {
        const post = Math.max(2, unit * .23);
        pen.fillRect(side * (half - post * .5) - post * .5, -clearance, post, clearance);
      }
      pen.fillStyle = "#b7d0c9";
      pen.fillRect(-half, -clearance - thickness, half * 2, thickness);
      for (const side of [-1, 1]) {
        const flagX = side * half * .65;
        path([{ x: flagX - thickness, y: -clearance }, { x: flagX + thickness, y: -clearance }, { x: flagX, y: -clearance + thickness * 1.7 }], red, true);
      }
    } else if (kind === "reef") {
      const rise = Math.min(half * .72, unit * 1.8);
      const outline = [
        { x: -half, y: 0 }, { x: -half * .58, y: -rise * .73 }, { x: -half * .23, y: -rise * .36 },
        { x: half * .1, y: -rise }, { x: half * .48, y: -rise * .38 }, { x: half * .68, y: -rise * .47 }, { x: half, y: 0 },
      ];
      path(outline, "#273443", true);
      path(outline, "#b7b7aa", false, Math.max(1, unit * .09));
      path([{ x: half * .1, y: -rise }, { x: half * .48, y: -rise * .38 }, { x: half * .29, y: -rise * .14 }], "#809393", true);
      path([{ x: -half, y: 1 }, { x: -half * .7, y: unit * .15 }, { x: half * .4, y: unit * .12 }, { x: half, y: 0 }], "#e2e2c9", false, 1.4);
    } else {
      const size = Math.max(4.5, Math.min(15, half * .50));
      const lift = Math.max(size * 1.3, unit * .8);
      pen.fillStyle = "rgba(163,210,211,.36)";
      pen.beginPath();
      pen.ellipse(0, 0, size, size * .22, 0, 0, TAU);
      pen.fill();
      pen.translate(0, -lift);
      pen.scale(size, size);
      if (kind === "lantern") {
        pen.strokeStyle = "#ffe1a2";
        pen.lineWidth = .14;
        pen.beginPath();
        pen.arc(0, -.66, .40, Math.PI, TAU);
        pen.stroke();
        const body = [{ x: -.56, y: -.7 }, { x: .56, y: -.7 }, { x: .82, y: -.35 }, { x: .73, y: .41 }, { x: .43, y: .74 }, { x: -.43, y: .74 }, { x: -.73, y: .41 }, { x: -.82, y: -.35 }];
        path(body, "#ffc773", true);
        pen.fillStyle = "#653d36";
        pen.fillRect(-.56, -.82, 1.12, .2);
        pen.fillRect(-.38, .61, .76, .18);
        pen.fillStyle = "#ffdb9e";
        pen.fillRect(-.11, .78, .22, .42);
        path([{ x: 0, y: -.52 }, { x: 0, y: .48 }], "#fff3b0", false, .32);
      } else {
        const shield = [{ x: 0, y: -1.05 }, { x: .88, y: -.65 }, { x: .73, y: .23 }, { x: 0, y: 1.05 }, { x: -.73, y: .23 }, { x: -.88, y: -.65 }];
        path(shield, "#356b79", true);
        path([...shield, shield[0]], aqua, false, .23);
        path([{ x: -.35, y: -.13 }, { x: -.08, y: .19 }, { x: .4, y: -.36 }], "#e6fff0", false, .19);
      }
    }
    pen.restore();
  }

  function boat(x: number, z: number, ghost: boolean, state: RaceState, time: number) {
    const p = position(x, z), s = Math.max(4, scale(z) * .63);
    const escape = ghost ? null : state.escape;
    const lift = escape ? escape.height * scale(z) / s : 0;
    pen.save();
    pen.translate(p.x, p.y);
    pen.scale(s, s);
    pen.globalAlpha = ghost ? .48 : 1;
    const turn = escape?.turnKick ?? 0;
    const skid = escape?.lastEvent === "wrongTurn" && !escape.lastTurnShielded ? escape.lane * state.hitFlash : 0;
    const heading = (ghost ? 0 : state.steer * (escape ? .33 : .18)) + turn * .48 + skid * .48;
    pen.save();
    pen.rotate(heading);
    if (escape) {
      pen.fillStyle = "rgba(8,25,37,.56)";
      pen.beginPath();
      pen.ellipse(0, .05, .84, 1.53, 0, 0, TAU);
      pen.fill();
      if (escape.landingKick > 0) {
        const strength = escape.landingKick;
        const radius = 1 + 2.2 * (1 - strength);
        pen.strokeStyle = `rgba(218,248,231,${strength * .92})`;
        pen.lineWidth = .17 * strength + .055;
        pen.beginPath();
        pen.ellipse(0, .3, radius * 1.2, radius * .76, 0, 0, TAU);
        pen.stroke();
      }
    }
    const wake = !ghost && state.boosting ? 6.6 : 3.45;
    const drift = turn * -2.3 - skid * 3;
    pen.lineWidth = .065;
    pen.strokeStyle = ghost ? "#9ccfce" : "rgba(188,221,217,.76)";
    pen.globalAlpha *= Math.max(.1, 1 - lift * .65);
    if (escape && state.boosting) {
      path([{ x: -.48, y: .95 }, { x: .48, y: .95 }, { x: drift + .31, y: 3.4 }, { x: drift, y: 6.6 }, { x: drift - .31, y: 3.4 }], "rgba(137,233,222,.43)", true);
      pen.strokeStyle = "#c7fff0";
      pen.lineWidth = .115;
    }
    for (const side of [-1, 1]) {
      pen.beginPath();
      pen.moveTo(side * .58, .55);
      pen.quadraticCurveTo(side * .68 + drift * .18, 1.57, drift + side * (1.18 + .15 * Math.sin(time * 4)), wake);
      pen.stroke();
      pen.beginPath();
      pen.moveTo(side * .73, 1.1);
      pen.lineTo(drift + side * 1.45, wake * 1.12);
      pen.stroke();
    }
    pen.restore();
    pen.translate(0, -lift);
    pen.rotate(heading);
    if (escape) {
      if (escape.shield) {
        pen.strokeStyle = aqua;
        pen.lineWidth = .14;
        pen.beginPath();
        pen.ellipse(0, -.24, 1.17, 2.16, 0, 0, TAU);
        pen.stroke();
      }
      pen.scale(1 + escape.duck * .16, 1 - escape.duck * .22);
    }
    pen.fillStyle = ghost ? "#77b5bb" : "#152b35";
    pen.beginPath();
    pen.moveTo(0, -1.95);
    pen.bezierCurveTo(.78, -.97, .92, .48, .54, 1.22);
    pen.quadraticCurveTo(0, 1.42, -.54, 1.22);
    pen.bezierCurveTo(-.92, .48, -.78, -.97, 0, -1.95);
    pen.fill();
    pen.strokeStyle = ghost ? "#ade2df" : chalk;
    pen.lineWidth = .095;
    pen.stroke();
    path([{ x: 0, y: -1.64 }, { x: .46, y: -.64 }, { x: 0, y: -.45 }, { x: -.46, y: -.64 }], ghost ? "#9ac9cc" : red, true);
    pen.fillStyle = ghost ? "#82b3ba" : "#d4c6a5";
    pen.fillRect(-.28, .18, .56, .53);
    if (escape) {
      const cabin = .75 * (1 - escape.duck);
      pen.fillStyle = cabin > .3 ? "#e0ae72" : "#87d7c9";
      pen.fillRect(-.28, -.1 - cabin, .56, .24 + cabin);
    }
    path([{ x: -.45, y: -.36 }, { x: .45, y: -.36 }], chalk, false, .08);
    pen.restore();
  }

  function render(state: RaceState, timeSeconds: number) {
    resize();
    if (!w || !h)
      return;
    distance = state.distance;
    course.update(distance, state.escape?.bends);
    pen.save();
    if (state.phase === "running" && state.cameraShake !== false && !reducedMotion.matches) {
      const impact = state.hitFlash, turn = state.escape?.turnKick ?? 0, landing = state.escape?.landingKick ?? 0;
      const power = Math.min(13, Math.min(w, h) * .025);
      const dx = power * (Math.sin(timeSeconds * 72) * impact + turn * (.72 + .27 * Math.cos(timeSeconds * 46)));
      const dy = power * (Math.cos(timeSeconds * 83) * impact * .7 + Math.sin(landing * 10) * landing * .94);
      if (Math.abs(dx) + Math.abs(dy) > .04) {
        const zoom = 1 + 2 * Math.max(Math.abs(dx) / w, Math.abs(dy) / h);
        pen.translate(w / 2 + dx, h / 2 + dy);
        pen.scale(zoom, zoom);
        pen.translate(-w / 2, -h / 2);
      }
    }
    backdrop(timeSeconds);
    ripples(timeSeconds);
    banks(-1);
    banks(1);
    if (state.escape) {
      laneDividers();
      fastWater(state);
    }
    const next = state.gates.find(g => !g.passed);
    type Feature = {
      z: number;
      paint: () => void;
    };
    const features: Feature[] = [];
    const inSight = (z: number) => z > distance - 38 && z < distance + sight;
    for (const g of state.gates)
      if (inSight(g.z))
        features.push({ z: g.z, paint: () => gate(g, g === next, timeSeconds) });
    for (const r of state.rocks)
      if (inSight(r.z))
        features.push({ z: r.z, paint: () => rock(r) });
    if (!state.escape && inSight(state.length)) {
      features.push({ z: state.length, paint: () => {
          const a = position(-12, state.length), b = position(12, state.length);
          pen.setLineDash([5, 5]);
          path([a, b], chalk, false, 2.5);
          pen.setLineDash([]);
        } });
    }
    if (state.escape) {
      for (const bend of state.escape.bends) {
        if (inSight(bend.z)) {
          const active = !bend.done && bend.z - distance <= state.escape.turnWindow;
          features.push({ z: bend.z, paint: () => turnSign(bend.z, bend.direction, active, bend.success) });
        }
      }
      for (const item of state.escape.items) {
        const pickup = item.kind === "lantern" || item.kind === "shield";
        if (inSight(item.z) && !(pickup && item.done)) features.push({ z: item.z, paint: () => escapeItem(item) });
      }
    }
    const ghost = state.ghost;
    if (ghost && inSight(ghost.distance))
      features.push({ z: ghost.distance, paint: () => boat(ghost.x, ghost.distance, true, state, timeSeconds) });
    features.push({ z: distance, paint: () => boat(state.x, distance, false, state, timeSeconds) });
    if (state.escape) {
      const gap = state.escape.gap;
      features.push({ z: distance - gap, paint: () => wave(gap, timeSeconds) });
    }
    features.sort((a, b) => b.z - a.z);
    for (const f of features)
      f.paint();
    pen.restore();
    if (state.hitFlash > 0) {
      pen.strokeStyle = `rgba(243,125,79,${state.hitFlash * .7})`;
      pen.lineWidth = 5;
      pen.strokeRect(2.5, 2.5, w - 5, h - 5);
    }
  }
  return { render, dispose() { canvas.width = 1; canvas.height = 1; } };
}
