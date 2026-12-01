import { isTargetVisible, MAP_BOUND as extent, SCAN_DURATION, type HarborState } from "./harbor-model";

const tau = Math.PI * 2;
const teal = "#9ae9dc";
const brass = "#ffc47e";

/** North-up chart. The overview covers the entire harbor; the helm follows the launch. */
export function createHarborChart(canvas: HTMLCanvasElement, overview = false) {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("A navigation chart needs a canvas");
  const ctx = context;
  let w = 0, h = 0, ratio = 0;
  let scale = 1, centreX = 0, centreZ = 0;
  const px = (x: number) => w / 2 + (x - centreX) * scale;
  const py = (z: number) => h / 2 + (z - centreZ) * scale;

  function ring(x: number, y: number, radius: number, color: string, thickness = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.stroke();
  }

  function polygon(points: number[][], color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      if (i === 0) ctx.moveTo(points[i][0], points[i][1]);
      else ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawWater(state: HarborState, time: number) {
    ctx.fillStyle = "#203846";
    ctx.fillRect(0, 0, w, h);
    const left = px(-extent), top = py(-extent), size = extent * 2 * scale;
    const sea = ctx.createLinearGradient(0, 0, w, h);
    sea.addColorStop(0, "#375667");
    sea.addColorStop(.65, "#294955");
    sea.addColorStop(1, "#193847");
    ctx.fillStyle = sea;
    ctx.fillRect(left, top, size, size);
    ctx.strokeStyle = "#708b88";
    ctx.lineWidth = overview ? 1 : 2;
    ctx.strokeRect(left, top, size, size);

    ctx.strokeStyle = overview ? "#73939250" : "#769a9c42";
    ctx.lineWidth = 1;
    ctx.beginPath();
    const spacing = overview ? 45 : 15;
    for (let n = -extent + spacing; n < extent; n += spacing) {
      ctx.moveTo(px(n), top); ctx.lineTo(px(n), top + size);
      ctx.moveTo(left, py(n)); ctx.lineTo(left + size, py(n));
    }
    ctx.stroke();
    if (!overview) {
      ctx.strokeStyle = "rgba(174,206,198,.27)";
      ctx.beginPath();
      for (let i = 0; i < 220; i++) {
        const x = ((i * 127 + i * i * 7) % 179) - 89;
        const z = ((i * 109 + i * i * 5) % 179) - 89;
        const y = py(z) + Math.sin(i + time) * .55;
        ctx.moveTo(px(x) - scale * .55, y);
        ctx.quadraticCurveTo(px(x), y - .7, px(x) + scale, y);
      }
      ctx.stroke();
    }
    if (state.scanLeft > 0) {
      const age = 1 - Math.min(1, state.scanLeft / SCAN_DURATION);
      const radius = (age * 255 + 2) * scale;
      ring(px(state.x), py(state.z), radius, "rgba(148,254,224,.76)", overview ? 1 : 2);
    }
  }

  function render(state: HarborState, time: number) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    if (width !== w || height !== h || dpr !== ratio) {
      w = width; h = height; ratio = dpr;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    scale = overview ? Math.min(w, h) / 198 : Math.max(w / 178, h / 89);
    const xLimit = Math.max(0, extent + 6 - w / (2 * scale));
    const zLimit = Math.max(0, extent + 6 - h / (2 * scale));
    centreX = overview ? 0 : Math.max(-xLimit, Math.min(xLimit, state.x));
    centreZ = overview ? 0 : Math.max(-zLimit, Math.min(zLimit, state.z));
    drawWater(state, time);

    for (const rock of state.rocks) {
      const x = px(rock.x), y = py(rock.z), r = rock.radius * scale;
      if (x < -r || x > w + r || y < -r || y > h + r) continue;
      polygon([[x-r,y],[x-r*.69,y-r*.68],[x+r*.16,y-r],[x+r*.83,y-r*.51],[x+r,y+r*.18],[x+r*.27,y+r*.8],[x-r*.58,y+r*.67]], "#182e3a");
      ctx.strokeStyle = "#9eaaa0"; ctx.lineWidth = overview ? .7 : 1.4; ctx.stroke();
      if (!overview) polygon([[x-r*.69,y-r*.68],[x+r*.16,y-r],[x-r*.14,y+r*.02]], "#718481");
    }

    const dx = px(state.dock.x), dy = py(state.dock.z), dockRadius = state.dock.radius * scale;
    if (!overview) {
      ctx.fillStyle = "#75cfc326";
      ctx.beginPath(); ctx.arc(dx, dy, dockRadius, 0, tau); ctx.fill();
      ctx.setLineDash([4, 5]); ring(dx, dy, dockRadius, teal, 1.5); ctx.setLineDash([]);
      ctx.fillStyle = "#bc9f76";
      ctx.fillRect(dx - dockRadius * .75, dy + dockRadius * .82, dockRadius * 1.5, scale * .9);
      for (const side of [-1, 1]) ctx.fillRect(dx + side * dockRadius * .7, dy + dockRadius * .25, scale * .75, dockRadius * .6);
    }
    const diamond = overview ? 4.8 : 5.5;
    if (overview) ring(dx, dy, 7.2, teal, 1);
    polygon([[dx,dy-diamond],[dx+diamond,dy],[dx,dy+diamond],[dx-diamond,dy]], teal);
    for (const target of state.targets) {
      if (!isTargetVisible(state, target)) continue;
      const x = px(target.x), y = py(target.z);
      const r = overview ? 3.2 : Math.max(6, scale * .86);
      ring(x, y, r, "#283742", overview ? 3 : 5);
      ring(x, y, r, brass, overview ? 2 : 3.1);
      if (!overview) {
        ctx.setLineDash([r * .58, r * .99]);
        ring(x, y, r, "#e97d55", 3.1);
        ctx.setLineDash([]);
      }
    }
    const unit = overview ? 3.8 : Math.min(12, Math.max(5.4, scale * .8));
    ctx.save();
    ctx.translate(px(state.x), py(state.z)); ctx.rotate(state.heading);
    if (!overview && state.speed > .6) {
      ctx.strokeStyle = "#c7e4dcba"; ctx.lineWidth = 1.4;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * unit * .5, unit);
        ctx.quadraticCurveTo(side * unit, unit * 2.2, side * unit * 2 - state.steer * unit, unit * (2.6 + state.speed * .22));
        ctx.stroke();
      }
    }
    polygon([[0,-unit*1.8],[unit*.89,unit*.96],[0,unit*.62],[-unit*.89,unit*.96]], "#fff0cd");
    ctx.strokeStyle = "#203746"; ctx.lineWidth = overview ? .8 : 1.5; ctx.stroke();
    if (!overview) polygon([[0,-unit*1.37],[unit*.34,-unit*.13],[-unit*.34,-unit*.13]], "#db7551");
    ctx.restore();
  }
  return { render, dispose() { canvas.width = 1; canvas.height = 1; } };
}
