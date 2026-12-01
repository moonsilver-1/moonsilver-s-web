"use client";

import Link from "next/link";
import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useSiteLanguage } from "@/app/components/language-provider";
import { useRiverRace, type Control } from "./use-river-race";
import { EscapeSignals } from "./escape-hud";
import type { EscapeAction } from "./escape";
import s from "./tide-run.module.css";

const HarborMission = lazy(() => import("./harbor/harbor-mission"));

const keyControls: Record<string, Control> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "boost",
  ArrowUp: "jump", KeyW: "jump", ArrowDown: "duck", KeyS: "duck",
};

function clock(seconds: number) {
  const tenths = Math.floor(seconds * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}.${tenths % 10}`;
}

export default function TideRun() {
  const { language } = useSiteLanguage();
  const en = language === "en";
  const canvas = useRef<HTMLCanvasElement>(null);
  const mapCanvas = useRef<HTMLCanvasElement>(null);
  const game = useRiverRace(canvas, mapCanvas);
  const [inHarbor, setInHarbor] = useState(false);
  const [rescueResult, setRescueResult] = useState<boolean | null>(null);
  const { hud } = game;
  const run = hud.escape;
  const stage = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const stroke = useRef<{ id: number; x: number; y: number } | null>(null);
  const running = hud.phase === "running", paused = hud.phase === "paused", finished = hud.phase === "finished";
  const intro = hud.phase === "ready";
  const feedback = hud.event === "gate" ? (en ? "Clean gate" : "穿门成功")
    : hud.event === "rock" ? (en ? "Reef  +3 s" : "触礁  +3 秒") : (en ? "Missed gate  +2 s" : "漏门  +2 秒");

  useEffect(() => {
    if (!inHarbor && (finished || paused)) primary.current?.focus({ preventScroll: true });
  }, [finished, paused, inHarbor]);

  function depart() {
    setRescueResult(null);
    game.launch();
    stage.current?.focus({ preventScroll: true });
  }
  function resume() {
    setRescueResult(null);
    game.togglePause();
    stage.current?.focus({ preventScroll: true });
  }
  function answerCall() {
    if (game.enterRescue()) setInHarbor(true);
  }
  function returnToRiver(rescued: boolean) {
    game.leaveRescue(rescued);
    setRescueResult(rescued);
    setInHarbor(false);
  }
  function pressKey(event: KeyboardEvent<HTMLElement>, down: boolean) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === "KeyE" && game.rescueAvailable && (running || paused)) {
      event.preventDefault();
      if (down && !event.repeat) answerCall();
      return;
    }
    if (event.code === "Escape" && (running || paused)) {
      event.preventDefault();
      if (down && !event.repeat) resume();
      return;
    }
    const action = keyControls[event.code];
    if (!running || !action || (!run && (action === "jump" || action === "duck"))) return;
    if (event.code === "Space" && event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    if (down && event.repeat) return;
    game.control(event.code, down ? action : undefined);
  }
  function startStroke(event: PointerEvent<HTMLDivElement>) {
    if (!running || !run || !event.isPrimary || event.button !== 0 ||
        (event.target instanceof Element && event.target.closest("button"))) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
  function moveStroke(event: PointerEvent<HTMLDivElement>) {
    const start = stroke.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    const action: EscapeAction = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? "left" : "right") : (dy < 0 ? "jump" : "duck");
    game.control("swipe", action);
    game.control("swipe");
    stroke.current = null;
  }
  function endStroke(event: PointerEvent<HTMLDivElement>) {
    if (event.type === "pointerup") moveStroke(event);
    if (stroke.current?.id === event.pointerId) stroke.current = null;
  }
  function padDown(event: PointerEvent<HTMLButtonElement>, action: Control) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    game.control("pad" + event.pointerId, action);
  }
  function padUp(event: PointerEvent<HTMLButtonElement>) { game.control("pad" + event.pointerId); }
  function pad(action: Control, symbol: string, label: string, keyName: string) {
    return <button type="button" aria-label={label} className={action === "boost" ? s.boostPad : undefined}
      onPointerDown={event => padDown(event, action)} onPointerUp={padUp}
      onPointerCancel={padUp} onLostPointerCapture={padUp}
      onClick={event => { if (event.detail === 0) { game.control("activate", action); game.control("activate"); } }}
      onKeyDown={event => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); game.control("pad-key", action); } }}
      onKeyUp={event => { if (event.key === " " || event.key === "Enter") game.control("pad-key"); }}
      onBlur={() => game.control("pad-key")}>
      <b aria-hidden="true">{symbol}</b><span>{label}</span><kbd>{keyName}</kbd>
    </button>;
  }
  return <><div hidden={inHarbor} className={s.shell} lang={en ? "en" : "zh-CN"}
    onKeyDown={event => pressKey(event, true)} onKeyUp={event => pressKey(event, false)}>
    <header className={s.toolbar}>
      <Link href="/fun" className={s.back}>← <span>{en ? "Playroom" : "游戏厅"}</span></Link>
      <div className={s.settings}>
        {game.has3d && <button type="button" onClick={() => { game.toggleChart(); if (running) stage.current?.focus({ preventScroll: true }); }} aria-pressed={game.chart}>
          <i aria-hidden="true">⌖</i>{en ? "Chart view" : "俯视航图"}</button>}
        <button type="button" aria-pressed={game.cameraShake} disabled={game.reducedMotion}
          title={game.reducedMotion ? (en ? "Reduced motion is on" : "系统已启用减少动态效果") : undefined}
          onClick={() => { game.toggleCameraShake(); if (running) stage.current?.focus({ preventScroll: true }); }}>
          <i aria-hidden="true">≈</i>{en ? (game.cameraShake ? "Shake on" : "Shake off") : (game.cameraShake ? "震屏开" : "震屏关")}</button>
        <button type="button" onClick={() => { game.toggleSound(); if (running) stage.current?.focus({ preventScroll: true }); }} aria-pressed={game.audible}>
          <i aria-hidden="true">♪</i>{game.audible ? (en ? "Sound on" : "声音开") : (en ? "Sound off" : "声音关")}</button>
      </div>
    </header>
    <div className={s.stage} ref={stage} tabIndex={-1} data-phase={hud.phase} data-mode={run ? "escape" : "trial"}
      onPointerDown={startStroke} onPointerMove={moveStroke} onPointerUp={endStroke}
      onPointerCancel={endStroke} onLostPointerCapture={endStroke}
      aria-label={en ? "Tide Run racecourse" : "钱塘江夜航赛道"}>
      <canvas ref={canvas} className={s.canvas} data-active={!game.chart} aria-hidden="true" />
      <canvas ref={mapCanvas} className={s.canvas} data-active={game.chart} aria-hidden="true" />
      {intro && <div className={s.briefing}>
        <div className={s.titleBlock}>
          <p className={s.kicker}>{en ? "钱塘江夜航" : "Qiantang River"}</p>
          <h1>{en ? "Tide Run" : "钱塘江夜航"}</h1>
          <div className={s.modes} role="group" aria-label={en ? "Game mode" : "选择玩法"}>
            <button type="button" aria-pressed={!!run} onClick={() => game.dock("escape")}>{en ? "Tide Escape" : "无尽逃潮"}</button>
            <button type="button" aria-pressed={!run} onClick={() => game.dock("trial")}>{en ? "Time Trial" : "航标计时"}</button>
            <Link href="/fun/tide-run/harbor">{en ? "Harbor Rescue" : "夜港搜救"} <span aria-hidden="true">↗</span></Link>
          </div>
          <p className={s.lede}>{run
            ? (en ? "Open the throttle. Jump the raft, then steer into the first bend when the arrow lights up." : "出航就给油。先跃过木排，等弯道箭头亮起，朝箭头方向打舵。")
            : (en ? "Thread the lighted gates to recharge. Hold boost on the straights and steer clear of the reefs." : "从两盏航灯之间穿过，为快艇蓄能。在直道按住冲刺，提前转向绕开暗礁。")}</p>
          <button type="button" className={s.primary} onClick={depart} disabled={!game.ready}>{run ? (en ? "Outrun the tide" : "开始逃潮") : (en ? "Cast off" : "出航")} <span aria-hidden="true">→</span></button>
        </div>
      </div>}
      {running && <>
        <h1 className={s.srOnly}>{en ? "Tide Run" : "钱塘江夜航"}</h1>
        <div className={s.instruments}>
          {run ? <>
            <div><small>{en ? "Score" : "得分"}</small><strong>{run.score}</strong></div>
            <div><small>{en ? "Distance" : "航程"}</small><strong>{Math.floor(hud.distance)}<em> m</em></strong></div>
            <div><small>{en ? "Lanterns" : "河灯"}</small><strong>{run.lanterns}</strong></div>
            {run.shield && <span className={s.charm}>{en ? "Charm" : "护符"}</span>}
          </> : <>
            <div><small>{en ? "Race time" : "赛时"}</small><strong>{clock(hud.elapsed + hud.penalty)}</strong></div>
            <div><small>{en ? "Gates" : "穿门"}</small><strong>{hud.cleared}<em> / {hud.gates}</em></strong></div>
          </>}
          <button type="button" className={s.pause} onClick={game.togglePause} aria-label={en ? "Pause" : "暂停"}>Ⅱ</button>
        </div>
        {run ? <EscapeSignals run={run} en={en} /> : <div className={s.nextGate} aria-hidden="true">{hud.nextDistance !== null
          ? <><b>{hud.nextDirection < 0 ? "↖" : hud.nextDirection > 0 ? "↗" : "↑"}</b> {en ? "Next gate" : "下一道门"} · {hud.nextDistance} m</>
          : (en ? "↑  Finish" : "↑  终点")}</div>}
        {game.rescueAvailable && <button type="button" className={s.radioCall} onClick={answerCall}
          title={en ? "Bring a survivor home for a charm and 150 points" : "接人返港可得护符和 150 分"}>
          <i aria-hidden="true">◉</i> {en ? "Answer distress call" : "接听港湾求救"} <kbd>E</kbd>
        </button>}
        {!run && hud.eventId > 0 && <div className={s.signal} key={hud.eventId} role="status">{feedback}{hud.event === "gate" && hud.combo > 1 && `  ×${hud.combo}`}</div>}
        <div className={s.dashboard}>
          {run ? <div className={s.tideGap} data-danger={run.gap <= 17}>
            <small>{en ? "Lead on tide" : "距潮头"}</small><strong>{run.gap}</strong> m
          </div> : <div className={s.speed}><strong>{Math.round(hud.speed * 3.6)}</strong> km/h</div>}
          <div className={s.battery} data-boosting={hud.boosting}>
            {run && <div className={s.escapeSpeed}><strong>{Math.round(hud.speed * 3.6)}</strong> km/h</div>}
            <span>{hud.boosting ? (en ? "Boosting" : "正在冲刺") : (en ? "Boost" : "冲刺能量")} <b>{Math.round(hud.charge * 100)}%</b></span>
            <meter min={0} max={1} value={hud.charge} aria-label={en ? "Boost reserve" : "冲刺能量"} />
          </div>
        </div>
      </>}
      {(paused || finished) && <div className={s.scrim}><section className={s.result}>
        <p className={s.kicker}>{en ? "Qiantang River" : "Qiantang River · 钱塘江"}</p>
        <h1>{paused ? (en ? "Race paused" : "航程暂停") : run ? (en ? "Caught by the tide" : "潮头追上了你") : (en ? "Across the line" : "抵达终点")}</h1>
        {paused && rescueResult !== null && <p className={s.debrief}>{rescueResult
          ? (en ? "Survivor ashore. Charm equipped · +150 points" : "已送人上岸，获得护符和 150 分。")
          : (en ? "Back on the river. Resume from where you left off." : "已返回主航道，可以从离开的位置继续。")}</p>}
        {finished && run && <>
          <div className={s.resultTime}>{run.score}</div>
          <p>{game.newBest ? (en ? "New high score" : "刷新最高分") : (en ? "Run score" : "本次得分")}</p>
          <dl><div><dt>{en ? "Distance" : "航程"}</dt><dd>{Math.floor(hud.distance)} m</dd></div>
            <div><dt>{en ? "Lanterns" : "收集河灯"}</dt><dd>{run.lanterns}</dd></div>
            <div><dt>{en ? "High score" : "个人最高分"}</dt><dd>{game.bestScore}</dd></div></dl>
        </>}
        {finished && !run && <>
          <div className={s.resultTime}>{clock(hud.elapsed + hud.penalty)}</div>
          <p>{game.newBest ? (en ? "Personal best" : "个人最佳") : (en ? "Finishing time" : "完赛成绩")}</p>
          <dl><div><dt>{en ? "On the water" : "航行时间"}</dt><dd>{clock(hud.elapsed)}</dd></div>
            <div><dt>{en ? "Penalties" : "罚时"}</dt><dd>+{hud.penalty} s</dd></div>
            <div><dt>{en ? "Gates" : "穿门"}</dt><dd>{hud.cleared} / {hud.gates}</dd></div></dl>
        </>}
        <div className={s.resultActions}><button type="button" ref={primary} className={s.primary} onClick={paused ? resume : depart}>
          {paused ? (en ? "Resume" : "继续航行") : run ? (en ? "Run again" : "再逃一次") : (en ? "Race your ghost" : "挑战最佳航迹")} <span aria-hidden="true">→</span></button>
          {paused && <button type="button" onClick={depart}>{en ? "Restart" : "重新出航"}</button>}
          {paused && game.rescueAvailable && <button type="button" onClick={answerCall}>{en ? "Answer distress call" : "接听港湾求救"}</button>}
          <button type="button" onClick={() => game.dock(run ? "escape" : "trial")}>{en ? "Back to dock" : "返回码头"}</button></div>
      </section></div>}
    </div>
    <div className={s.courseLine} role={run ? "meter" : "progressbar"} aria-label={run ? (en ? "Lead on tide" : "距潮头") : (en ? "Course progress" : "赛道进度")}
      data-danger={!!run && run.gap <= 17} aria-valuemin={0} aria-valuemax={run ? 60 : 100}
      aria-valuenow={run ? run.gap : Math.round(hud.distance / hud.length * 100)}>
      <i style={{ transform: `scaleX(${run ? run.gap / 60 : hud.distance / hud.length})` }} />
    </div>
    {running && <div className={s.pads} data-escape={!!run}>
      {pad("left","←",run ? (en ? "Left" : "向左") : (en ? "Port" : "左转"),"A / ←")}
      {pad("right","→",run ? (en ? "Right" : "向右") : (en ? "Starboard" : "右转"),"D / →")}
      {run && pad("jump","↑",en ? "Jump" : "跃浪","W / ↑")}
      {run && pad("duck","↓",en ? "Duck" : "压舱","S / ↓")}
      {pad("boost","↟",run ? (en ? "Boost" : "冲刺") : (en ? "Hold boost" : "按住冲刺"),"Space")}
    </div>}
    <div className={s.courseNotes}>
      {run ? <>
        <div><strong>{en ? "Tide Escape" : "无尽逃潮"}</strong><i> / </i>{running ? (en ? "Swipe to move" : "滑动江面操控") : (en ? "Three channels" : "三条水道")}</div>
        <div><span>{en ? "High score" : "个人最高分"}</span><strong>{game.bestScore || "—"}</strong></div>
      </> : <>
        <div><span>{en ? "Course" : "航道"}</span><strong>{(hud.length / 1000).toFixed(2)} km</strong><i> / </i>{hud.gates} {en ? "gates" : "道航门"}</div>
        <div><span>{en ? "Personal best" : "个人最佳"}</span><strong>{game.bestTime === null ? "—" : clock(game.bestTime)}</strong></div>
      </>}
    </div>
    <details className={s.rules}><summary>{run ? (en ? "How to outrun the tide" : "逃潮操作与得分") : (en ? "Helm controls & timing" : "操舵与计时规则")}</summary>
      {run ? <>
        <p>{en ? "Swipe left or right to change channels. At a bend, swipe toward the arrow when it lights up to take the turn. Swipe up to jump and down to duck. The on-screen buttons, arrow keys and WASD do the same. Hold Space or Boost to pull away. Esc pauses." : "直道左右滑换道，到了弯口，等箭头亮起再朝它的方向滑；上滑跃浪，下滑压舱。屏幕按钮、方向键和 WASD 都可以完成同样的动作。按住空格或冲刺键加速，Esc 暂停。"}</p>
        <p>{en ? "Score a point per metre, 25 per lantern, 40 per clear row and 60 per clean turn. Lanterns recharge boost. Miss a turn and you skid to the outside and lose speed. A charm absorbs one impact. If the tide catches you, the run ends." : "每米得 1 分，拾灯加 25 分并补充能量，避过一组障碍加 40 分，成功压弯加 60 分。漏弯会失速并滑向外道，护符能挡一次撞击。潮头追上船尾，本局结束。"}</p>
        <p>{en ? "A distress call opens after 160 metres. Press E or answer on screen to enter the harbor. Deliver one survivor for a charm and 150 points. Your river run waits while you're away." : "航行 160 米后可接到港湾求救。按 E 或点求救按钮进港，送一人上岸可获护符和 150 分。进港期间，原航程暂停。"}</p>
      </> : <>
      <p>{en ? "Steer with A / D or ← / →. Hold Space to boost. On touch screens, hold the helm and boost buttons together. Esc pauses the race." : "按 A、D 或方向键控制左右，按住空格冲刺，Esc 暂停。触屏上可以一手掌舵，一手按住冲刺。"}</p>
      <p>{en ? "Each clean gate restores 18% boost. Missing a gate adds 2 seconds. Hitting a reef adds 3 seconds and slows the boat. Your fastest run on this device returns as a ghost on your next start." : "穿门补充 18% 冲刺能量。漏门罚 2 秒，触礁罚 3 秒并减速。最快成绩保存在这台设备上，再次出航时可以追逐自己的航迹。"}</p>
      </>}
    </details>
  </div>
  {inHarbor && <Suspense fallback={<div className={s.shell}><p role="status">{en ? "Entering the harbor…" : "正在进港…"}</p>
    <button type="button" onClick={() => returnToRiver(false)}>{en ? "Back to river" : "返回主航道"}</button></div>}>
    <HarborMission short onExit={returnToRiver} />
  </Suspense>}</>;
}
