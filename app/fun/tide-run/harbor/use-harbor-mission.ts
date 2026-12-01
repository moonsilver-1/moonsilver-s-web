"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { createHarborChart } from "./harbor-chart";
import { createHarbor, isTargetVisible, pingHarbor, stepHarbor, type HarborState } from "./harbor-model";

export type HelmControl = "left" | "right" | "throttle" | "brake";
type CanvasRef = RefObject<HTMLCanvasElement | null>;

function instruments(state: HarborState, searchWithPassenger = false) {
  let nearest = null;
  let distance = Infinity;
  for (const target of state.targets) {
    if (!isTargetVisible(state, target)) continue;
    const range = Math.hypot(target.x - state.x, target.z - state.z);
    if (range < distance) { distance = range; nearest = target; }
  }
  const seekingSecond = searchWithPassenger && state.scanLeft > 0 && nearest && state.aboard === 1 && state.saved + state.aboard < state.goal;
  const home = state.aboard > 0 && !seekingSecond;
  const waypoint = home ? state.dock : nearest;
  const dx = waypoint ? waypoint.x - state.x : 0, dz = waypoint ? waypoint.z - state.z : 0;
  return {
    phase: state.phase, speed: Math.round(state.speed), time: Math.ceil(state.timeLeft), aboard: state.aboard,
    saved: state.saved, goal: state.goal, cooldown: Math.ceil(state.scanCooldown),
    event: state.event, eventId: state.eventId, home, waypoint: !!waypoint, range: Math.round(Math.hypot(dx, dz)),
    bearing: (Math.round(Math.atan2(dx, -dz) * 4 / Math.PI) + 8) % 8,
    heading: (Math.round(state.heading * 4 / Math.PI) % 8 + 8) % 8,
  };
}

export function useHarborMission(short: boolean, world: CanvasRef, chart: CanvasRef, radar: CanvasRef) {
  const [initial] = useState(() => createHarbor(undefined, short));
  const state = useRef(initial);
  const [hud, setHud] = useState(() => instruments(initial));
  const held = useRef(new Map<string, HelmControl>());
  const searchWithPassenger = useRef(false);
  const chartMode = useRef(true);
  const [useChart, setUseChart] = useState(true);
  const [hasWorld, setHasWorld] = useState(false);

  function depart() {
    state.current = createHarbor(Math.floor(Math.random() * 0x100000000), short);
    state.current.phase = "running";
    searchWithPassenger.current = false;
    held.current.clear();
    setHud(instruments(state.current));
  }
  function pause() {
    const boat = state.current;
    if (boat.phase !== "running" && boat.phase !== "paused") return;
    boat.phase = boat.phase === "running" ? "paused" : "running";
    held.current.clear();
    setHud(instruments(boat, searchWithPassenger.current));
  }
  function sonar() {
    if (state.current.phase !== "running" || state.current.scanCooldown > 0) return;
    searchWithPassenger.current = state.current.aboard === 1;
    pingHarbor(state.current);
    setHud(instruments(state.current, searchWithPassenger.current));
  }
  function control(id: string, value?: HelmControl) {
    if (value && state.current.phase === "running") held.current.set(id, value);
    else held.current.delete(id);
  }
  function releaseControls() { held.current.clear(); }
  function switchView() {
    if (!hasWorld) return;
    chartMode.current = !chartMode.current;
    setUseChart(chartMode.current);
  }

  useEffect(() => {
    const surface = world.current, chartCanvas = chart.current, radarCanvas = radar.current;
    if (!surface || !chartCanvas || !radarCanvas) return;
    const map = createHarborChart(chartCanvas);
    const compass = createHarborChart(radarCanvas, true);
    let scene: ReturnType<typeof createHarborChart> | null = null;
    let active = true, frame = 0, previous = 0, lastHud = 0, lastPaint = -1000;
    const keys = held.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    function fallback() {
      scene?.dispose(); scene = null;
      chartMode.current = true; setUseChart(true); setHasWorld(false); lastPaint = -1000;
    }
    function lost(event: Event) { event.preventDefault(); fallback(); }
    surface.addEventListener("webglcontextlost", lost);
    void import("./harbor-scene").then(({ createHarborScene }) => {
      if (!active) return;
      scene = createHarborScene(surface);
      scene.render(state.current, state.current.elapsed);
      chartMode.current = false; setUseChart(false); setHasWorld(true); lastPaint = -1000;
    }).catch(() => { if (active) fallback(); });

    function suspend() {
      keys.clear(); previous = 0;
      if (state.current.phase !== "running") return;
      state.current.phase = "paused";
      setHud(instruments(state.current, searchWithPassenger.current));
    }
    function visibility() { if (document.hidden) suspend(); }
    function releaseKey(event: KeyboardEvent) { keys.delete(event.code); }
    window.addEventListener("blur", suspend);
    window.addEventListener("keyup", releaseKey);
    document.addEventListener("visibilitychange", visibility);
    function tick(now: number) {
      const dt = previous ? Math.min(.25, (now - previous) / 1000) : 0;
      previous = now;
      const boat = state.current;
      const running = boat.phase === "running";
      if (running) {
        let left = false, right = false, throttle = false, brake = false;
        for (const input of keys.values()) {
          if (input === "left") left = true;
          else if (input === "right") right = true;
          else if (input === "throttle") throttle = true;
          else brake = true;
        }
        const before = boat.eventId;
        stepHarbor(boat, { steer: Number(right) - Number(left), throttle: Number(throttle), brake }, dt);
        if (boat.phase !== "running" || before !== boat.eventId || now - lastHud > 95) {
          if (boat.phase !== "running") keys.clear();
          setHud(instruments(boat, searchWithPassenger.current)); lastHud = now;
        }
      }
      if (!document.hidden && (running || now - lastPaint > (reduced.matches ? 450 : 120))) {
        const time = boat.phase === "ready" && !reduced.matches ? now / 1000 : boat.elapsed;
        if (chartMode.current || !scene) map.render(boat, time);
        else scene.render(boat, time);
        compass.render(boat, time);
        lastPaint = now;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      active = false; cancelAnimationFrame(frame); keys.clear();
      surface.removeEventListener("webglcontextlost", lost);
      window.removeEventListener("blur", suspend);
      window.removeEventListener("keyup", releaseKey);
      document.removeEventListener("visibilitychange", visibility);
      scene?.dispose(); map.dispose(); compass.dispose();
    };
  }, [world, chart, radar]);
  return { hud, depart, pause, sonar, control, releaseControls, switchView, hasWorld, useChart };
}
