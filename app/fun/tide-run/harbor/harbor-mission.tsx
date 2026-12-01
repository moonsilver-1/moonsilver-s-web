"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useSiteLanguage } from "@/app/components/language-provider";
import { useHarborMission, type HelmControl } from "./use-harbor-mission";
import s from "./harbor.module.css";

const keys: Record<string, HelmControl> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "throttle", KeyW: "throttle", ArrowDown: "brake", KeyS: "brake",
};
const bearings = { zh: ["北","东北","东","东南","南","西南","西","西北"], en: ["N","NE","E","SE","S","SW","W","NW"] };

export default function HarborMission({ short, onExit, sceneReturn }: { short: boolean; onExit: (rescued: boolean) => void; sceneReturn?: ReactNode }) {
  const { language } = useSiteLanguage(), en = language === "en";
  const world = useRef<HTMLCanvasElement>(null), chart = useRef<HTMLCanvasElement>(null), radar = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null), primary = useRef<HTMLButtonElement>(null);
  const game = useHarborMission(short, world, chart, radar);
  const { hud } = game;
  const ready = hud.phase === "ready", running = hud.phase === "running", paused = hud.phase === "paused", won = hud.phase === "won";
  const title = en ? "Harbor Rescue" : "夜港搜救";
  const directions = bearings[language];
  const timer = Math.floor(hud.time / 60) + ":" + String(hud.time % 60).padStart(2, "0");
  const status = hud.event === "pickup" ? (en ? "Survivor aboard" : "已接到落水者")
    : hud.event === "deliver" ? (en ? "Crew safely ashore" : "乘员已平安上岸")
    : hud.event === "rock" ? (en ? "Reef struck" : "触礁减速")
    : hud.event === "ping" ? (en ? "Sonar sweep" : "声呐正在搜索") : "";
  const nav = hud.home ? (en ? "Dock" : "返航码头") : (en ? "Distress signal" : "求救信号");

  useEffect(() => {
    if (hud.phase === "running") stage.current?.focus({ preventScroll: true });
    else primary.current?.focus({ preventScroll: true });
  }, [hud.phase]);

  function keyboard(event: KeyboardEvent<HTMLElement>, down: boolean) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.code === "Escape" && (running || paused)) {
      event.preventDefault();
      if (down && !event.repeat) game.pause();
      return;
    }
    if (!running) return;
    if (event.code === "Space") {
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (down && !event.repeat) game.sonar();
      return;
    }
    const control = keys[event.code];
    if (!control) return;
    event.preventDefault();
    game.control(event.code, down ? control : undefined);
  }

  function pad(value: HelmControl, icon: string, label: string) {
    return <button type="button" disabled={!running}
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
        game.control("pointer" + event.pointerId, value);
      }}
      onPointerUp={event => game.control("pointer" + event.pointerId)}
      onLostPointerCapture={event => game.control("pointer" + event.pointerId)}
      onPointerCancel={event => game.control("pointer" + event.pointerId)}
      onKeyDown={event => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault(); game.control("pad" + value, value);
      }}
      onKeyUp={event => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault(); game.control("pad" + value);
      }}
      onBlur={() => game.control("pad" + value)}>
      <b aria-hidden="true">{icon}</b><span>{label}</span>
    </button>;
  }

  return <section className={s.shell} lang={en ? "en" : "zh-CN"} aria-label={title}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) game.releaseControls(); }}
    onKeyDown={event => keyboard(event, true)} onKeyUp={event => keyboard(event, false)}>
    <header className={s.toolbar}>
      <button onClick={() => onExit(won)}>← {en ? "Return to dock" : "返回码头"}</button>
      {sceneReturn}
      {game.hasWorld && <button aria-pressed={game.useChart} onClick={() => { game.switchView(); if (running) stage.current?.focus(); }}>
        {en ? "Chart view" : "俯视航图"}
      </button>}
    </header>
    <div ref={stage} tabIndex={-1} className={s.stage} data-phase={hud.phase} aria-label={en ? "Rescue helm" : "救援艇驾驶台"}>
      <canvas ref={world} className={s.world} data-visible={!game.useChart} aria-hidden="true"/>
      <canvas ref={chart} className={s.world} data-visible={game.useChart} aria-hidden="true"/>
      {ready ? <div className={s.briefing}>
        <div>
          <p className={s.eyebrow}>{en ? "Qiantang River · Rescue station" : "钱塘江 · 水上救援站"}</p>
          <h1>{title}</h1>
          <p>{en ? `Use sonar to find ${short ? "one survivor" : hud.goal + " survivors"}. Slow beside an orange life ring, then return to the teal dock.`
            : `发声呐寻找 ${hud.goal} 位落水者。靠近橙色救生圈时刹船，再把乘员送回青色菱形码头。`}</p>
          <button className={s.primary} ref={primary} onClick={game.depart}>{en ? "Start rescue" : "开始救援"} <i aria-hidden="true">↗</i></button>
        </div>
      </div> : <h1 className={s.srOnly}>{title}</h1>}
      {running && <>
        <div className={s.hud}>
          <div><small>{en ? "Time left" : "剩余时间"}</small><strong data-low={hud.time <= 12}>{timer}</strong></div>
          <div><small>{en ? "Ashore" : "已送回"}</small><strong>{hud.saved}<em> / {hud.goal}</em></strong></div>
          <div><small>{en ? "Aboard" : "船上乘员"}</small><strong>{hud.aboard}<em> / 2</em></strong></div>
          <button className={s.pause} aria-label={en ? "Pause rescue" : "暂停救援"} onClick={game.pause}>Ⅱ</button>
        </div>
        <div className={s.helm}>
          <span>{en ? "Heading" : "航向"} <b>{directions[hud.heading]}</b></span>
          <strong>{hud.speed}<small> m/s</small></strong>
          <span>{hud.waypoint ? `${nav} · ${directions[hud.bearing]} ${hud.range} m` : en ? "Ping sonar to locate survivors" : "发声呐定位落水者"}</span>
        </div>
        {status && <div key={hud.eventId} className={s.signal} role="status">{status}</div>}
      </>}
      <figure className={s.radar} hidden={!running}>
        <figcaption>{en ? "Harbor" : "港区"} <b>N ↑</b></figcaption>
        <canvas ref={radar} aria-label={en ? "North-up sonar chart" : "北向上声呐小地图"}/>
        <div><span>◆</span> {en ? "Dock" : "码头"} <i>○</i> {en ? "SOS" : "求救"}</div>
      </figure>
      {!ready && !running && <div className={s.scrim}><div className={s.card}>
        <p className={s.eyebrow}>{title}</p>
        <h2>{paused ? (en ? "Rescue paused" : "救援已暂停") : won ? (en ? "All safely ashore" : "全员平安归港") : (en ? "Time is up" : "救援时间已到")}</h2>
        <p>{en ? `${hud.saved} of ${hud.goal} survivors ashore` : `已送回 ${hud.saved} / ${hud.goal} 人`}</p>
        <div className={s.actions}>
          {paused ? <button ref={primary} className={s.primary} onClick={game.pause}>{en ? "Resume rescue" : "继续救援"}</button>
            : <button ref={primary} className={s.primary} onClick={() => onExit(won)}>{won ? (en ? "Return with crew" : "带队归航") : (en ? "Return to dock" : "返回码头")}</button>}
          <button onClick={game.depart}>{en ? "Restart" : "重新开始"}</button>
          {paused && <button onClick={() => onExit(false)}>{en ? "Abandon rescue" : "放弃救援"}</button>}
        </div>
      </div></div>}
    </div>
    <div className={s.controls} aria-label={en ? "Helm controls" : "驾驶操作"}>
      <div>{pad("left", "↶", en ? "Port" : "左舵")}{pad("right", "↷", en ? "Starboard" : "右舵")}</div>
      <button disabled={!running || hud.cooldown > 0} onClick={game.sonar} className={s.sonar}>
        {en ? "Sonar" : "声呐"}{hud.cooldown > 0 ? ` · ${hud.cooldown}s` : ""}
      </button>
      <div>{pad("brake", "↓", en ? "Brake" : "刹船")}{pad("throttle", "↑", en ? "Throttle" : "给油")}</div>
    </div>
    <p className={s.keys}>{en ? "WASD or arrows to steer, throttle and brake · Space to ping · Esc to pause" : "W / ↑ 给油，S / ↓ 刹船，A、D / ←、→ 转舵，空格发声呐，Esc 暂停"}</p>
    <p className={s.tip}>{en ? "Hold a helm control and throttle together. Slow to 4 m/s beside a survivor and to 5 m/s inside the dock to transfer passengers." : "可双指同时按住转舵和给油。接近落水者时降至 4 m/s；进入码头圈后降至 5 m/s，乘员会自动上岸。"}
      {!short && (en ? " There are two seats. Ping again with one passenger aboard to find a second before docking." : "船上有两个座位，接到一人后可再次发声呐，顺路再接一位。")}</p>
  </section>;
}
