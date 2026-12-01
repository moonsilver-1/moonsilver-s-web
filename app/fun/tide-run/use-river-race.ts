"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { createRace, stepRace, type RaceMode, type RaceState } from "./race";
import { actEscape, type EscapeAction } from "./escape";
import { createChartView } from "./chart-view";
import { readEscapeScore, readRecord, sampleAt, saveEscapeScore, saveRecord, type RecordRun, type Sample } from "./record";
import { createRiverSound } from "./sound";

export type Control = EscapeAction | "boost";
type View = ReturnType<typeof createChartView>;
const firstHarborCall = 160;

function instrument(race: RaceState) {
  const next = race.gates.find(gate => !gate.passed);
  const escape = race.escape;
  const threat = escape?.items.find(item =>
    !item.done && item.z >= race.distance && item.kind !== "lantern" && item.kind !== "shield" &&
    Math.abs(item.x - escape.lane * 8) <= item.halfWidth
  );
  const threatDistance = threat ? Math.ceil(threat.z - race.distance) : 0;
  const bend = escape?.bends.find(candidate => !candidate.done && candidate.z >= race.distance);
  const bendDistance = bend ? Math.ceil(bend.z - race.distance) : 0;
  const approachingBend = !!bend && (!threat || bend.z < threat.z);
  return {
    phase: race.phase, elapsed: race.elapsed, penalty: race.penalty, distance: race.distance,
    length: race.length, speed: race.speed, charge: race.charge, boosting: race.boosting,
    cleared: race.cleared, combo: race.combo, gates: race.gates.length,
    event: race.lastEvent, eventId: race.eventId,
    nextDirection: next ? Math.sign(Math.abs(next.x - race.x) < next.width ? 0 : next.x - race.x) : 0,
    nextDistance: next ? Math.max(0, Math.ceil(next.z - race.distance)) : null,
    escape: escape ? {
      gap: Math.ceil(escape.gap), score: escape.score, lanterns: escape.lanterns, shield: escape.shield,
      lane: escape.lane,
      event: escape.lastEvent === "wrongTurn" && escape.lastTurnShielded ? "block" as const : escape.lastEvent,
      eventId: escape.eventId,
      threat: threat?.kind, threatDistance, secondsToThreat: threatDistance / Math.max(1, race.speed),
      bend: approachingBend ? bend.direction : 0, bendDistance, secondsToBend: bendDistance / Math.max(1, race.speed),
      turnNow: approachingBend && bend.z - race.distance <= escape.turnWindow,
    } : null,
  };
}

export function useRiverRace(canvas: RefObject<HTMLCanvasElement | null>, mapCanvas: RefObject<HTMLCanvasElement | null>) {
  const [initial] = useState(() => createRace("escape"));
  const race = useRef(initial);
  const [hud, setHud] = useState(() => instrument(initial));
  const held = useRef(new Map<string, Control>());
  const best = useRef<RecordRun | null>(null);
  const trail = useRef<Sample[]>([]);
  const [bestTime, setBestTime] = useState<number | null>(null);
  const escapeRecord = useRef(0);
  const [bestScore, setBestScore] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const sound = useRef<ReturnType<typeof createRiverSound> | null>(null);
  const [audible, setAudible] = useState(false);
  const [has3d, setHas3d] = useState(false);
  const [chart, setChart] = useState(true);
  const preferChart = useRef(true);
  const [ready, setReady] = useState(false);
  const shakePreference = useRef(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cameraShake, setCameraShake] = useState(true);
  const [nextHarborCall, setNextHarborCall] = useState(firstHarborCall);
  const onRescue = useRef(false);

  function control(id: string, value?: Control) {
    if (!value || race.current.phase !== "running") {
      held.current.delete(id);
      return;
    }
    if (held.current.has(id)) return;
    held.current.set(id, value);
    if (race.current.escape && value !== "boost") {
      const previousEvent = race.current.escape.eventId;
      actEscape(race.current, value);
      if (previousEvent !== race.current.escape.eventId) sound.current?.escapeCue(race.current.escape.lastEvent);
      setHud(instrument(race.current));
    }
  }

  function dock(mode: RaceMode) {
    race.current = createRace(mode);
    race.current.cameraShake = cameraShake;
    held.current.clear();
    trail.current = [];
    sound.current?.update(0, false, false);
    setNewBest(false);
    setHud(instrument(race.current));
  }

  function launch() {
    const mode = race.current.escape ? "escape" : "trial";
    race.current = createRace(mode, mode === "escape" ? Math.floor(Math.random() * 0x100000000) : undefined);
    race.current.cameraShake = cameraShake;
    race.current.phase = "running";
    held.current.clear();
    trail.current = mode === "trial" ? [[0, race.current.x, 0]] : [];
    setNewBest(false);
    onRescue.current = false;
    setNextHarborCall(firstHarborCall);
    setHud(instrument(race.current));
  }

  function enterRescue() {
    const current = race.current;
    if (onRescue.current || !current.escape || current.distance < nextHarborCall ||
        (current.phase !== "running" && current.phase !== "paused")) return false;
    onRescue.current = true;
    current.phase = "paused";
    held.current.clear();
    sound.current?.update(0, false, false);
    setNextHarborCall(current.distance + 700);
    setHud(instrument(current));
    return true;
  }

  function leaveRescue(rescued: boolean) {
    const current = race.current, escape = current.escape;
    if (!onRescue.current || !escape) return;
    onRescue.current = false;
    if (rescued) {
      escape.bonusScore += 150;
      escape.score = Math.floor(current.distance) + escape.bonusScore;
      escape.shield = true;
      escape.lastEvent = "shield";
      escape.eventId++;
      sound.current?.escapeCue("shield");
    }
    setHud(instrument(current));
  }

  function togglePause() {
    if (race.current.phase === "running") race.current.phase = "paused";
    else if (race.current.phase === "paused") race.current.phase = "running";
    else return;
    held.current.clear();
    sound.current?.update(0, false, false);
    setHud(instrument(race.current));
  }

  function toggleChart() {
    if (!has3d) return;
    preferChart.current = !preferChart.current;
    setChart(preferChart.current);
  }

  function toggleCameraShake() {
    if (reducedMotion) return;
    const next = !shakePreference.current;
    shakePreference.current = next;
    race.current.cameraShake = next;
    setCameraShake(next);
    try { localStorage.setItem("moonsilver.tide-run.camera-shake", next ? "on" : "off"); } catch { /* Use the preference for this session. */ }
  }

  function toggleSound() {
    if (sound.current) {
      sound.current.dispose();
      sound.current = null;
      setAudible(false);
    } else {
      try {
        sound.current = createRiverSound();
        sound.current.enable();
        setAudible(true);
      } catch { setAudible(false); }
    }
  }

  useEffect(() => {
    const surface = canvas.current, map = mapCanvas.current;
    if (!surface || !map) return;
    let active = true, frame = 0, previous = 0, lastHud = 0, lastPaint = -1000, visible = true;
    let scene: View | null = null;
    const chartView = createChartView(map);
    best.current = readRecord();
    setBestTime(best.current?.total ?? null);
    escapeRecord.current = readEscapeScore();
    setBestScore(escapeRecord.current);
    setReady(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    try { shakePreference.current = localStorage.getItem("moonsilver.tide-run.camera-shake") !== "off"; } catch { /* Keep the session default. */ }
    function applyMotionPreference() {
      const effective = shakePreference.current && !reduced.matches;
      race.current.cameraShake = effective;
      setCameraShake(effective);
      setReducedMotion(reduced.matches);
    }
    applyMotionPreference();
    reduced.addEventListener("change", applyMotionPreference);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) suspend();
      lastPaint = -1000;
    });
    intersection.observe(map.parentElement!);
    function switchToChart() {
      preferChart.current = true;
      setChart(true);
      setHas3d(false);
      scene?.dispose();
      scene = null;
      lastPaint = -1000;
    }
    function lost(event: Event) {
      event.preventDefault();
      switchToChart();
    }
    surface.addEventListener("webglcontextlost", lost);
    void import("./river-scene").then(({ createRiverScene }) => {
      if (!active) return;
      scene = createRiverScene(surface);
      scene.render(race.current, 0);
      preferChart.current = false;
      setChart(false);
      setHas3d(true);
      lastPaint = -1000;
    }).catch(() => { if (active) switchToChart(); });

    function suspend() {
      previous = 0;
      held.current.clear();
      if (race.current.phase === "running") {
        race.current.phase = "paused";
        sound.current?.update(0, false, false);
        setHud(instrument(race.current));
      }
    }
    const visibility = () => { if (document.hidden) suspend(); };
    const releaseKey = (event: globalThis.KeyboardEvent) => { held.current.delete(event.code); };
    window.addEventListener("blur", suspend);
    window.addEventListener("keyup", releaseKey);
    document.addEventListener("visibilitychange", visibility);

    function runFrame(now: number) {
      const dt = previous ? Math.min(0.25, (now - previous) / 1000) : 0;
      previous = now;
      const current = race.current;
      if (current.phase === "running") {
        const controls = [...held.current.values()];
        const input = { steer: Number(controls.includes("right")) - Number(controls.includes("left")), boost: controls.includes("boost") };
        const eventId = current.escape?.eventId ?? current.eventId;
        stepRace(current, input, dt);
        const log = trail.current;
        if (!current.escape) {
          if (current.elapsed - log[log.length - 1][0] >= 0.25) log.push([current.elapsed, current.x, current.distance]);
          current.ghost = best.current ? sampleAt(best.current.samples, current.elapsed) : null;
        }
        const finished = (current.phase as RaceState["phase"]) === "finished";
        if (finished) {
          held.current.clear();
        }
        if (finished && current.escape) {
          const best = Math.max(escapeRecord.current, readEscapeScore());
          const score = Math.max(current.escape.score, best);
          if (score > best) { saveEscapeScore(score); setNewBest(true); }
          escapeRecord.current = score;
          setBestScore(score);
        } else if (finished) {
          const score = current.elapsed + current.penalty;
          if (!best.current || score < best.current.total) {
            if (log[log.length - 1][0] < current.elapsed) log.push([current.elapsed, current.x, current.distance]);
            best.current = { total: score, samples: log };
            saveRecord(best.current);
            setBestTime(score);
            setNewBest(true);
          }
        }
        const eventChanged = (current.escape?.eventId ?? current.eventId) !== eventId;
        if (finished || eventChanged || now - lastHud >= 75) {
          setHud(instrument(current));
          sound.current?.update(current.speed, current.boosting, !finished);
          if (finished || eventChanged) {
            if (current.escape) {
              const cue = current.escape.lastEvent === "wrongTurn" && current.escape.lastTurnShielded ? "block" : current.escape.lastEvent;
              sound.current?.escapeCue(finished ? "caught" : cue);
            }
            else sound.current?.signal(current.lastEvent === "gate", finished);
          }
          lastHud = now;
        }
      }
      const playing = current.phase === "running";
      if (visible && !document.hidden && (playing || now - lastPaint >= (reduced.matches ? 400 : 80))) {
        const time = playing || current.phase !== "ready" ? current.elapsed : reduced.matches ? 0 : now / 1000;
        if (preferChart.current || !scene) chartView.render(current, time);
        else scene.render(current, time);
        lastPaint = now;
      }
      frame = requestAnimationFrame(runFrame);
    }
    frame = requestAnimationFrame(runFrame);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      intersection.disconnect();
      reduced.removeEventListener("change", applyMotionPreference);
      window.removeEventListener("blur", suspend);
      window.removeEventListener("keyup", releaseKey);
      document.removeEventListener("visibilitychange", visibility);
      surface.removeEventListener("webglcontextlost", lost);
      scene?.dispose();
      chartView.dispose();
      sound.current?.dispose();
      sound.current = null;
    };
  }, [canvas, mapCanvas]);

  return { ready, hud, bestTime, bestScore, newBest, chart, has3d, audible, cameraShake, reducedMotion,
    rescueAvailable: !!hud.escape && hud.distance >= nextHarborCall, enterRescue, leaveRescue,
    launch, dock, togglePause, toggleChart, toggleSound, toggleCameraShake, control };
}
