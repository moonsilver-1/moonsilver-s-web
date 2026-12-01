import type { useRiverRace } from "./use-river-race";
import s from "./tide-run.module.css";

export type EscapeHud = NonNullable<ReturnType<typeof useRiverRace>["hud"]["escape"]>;

const callouts = {
  lantern: ["拾到河灯", "Lantern collected"],
  shield: ["护符就位", "Charm equipped"],
  block: ["护符挡住了撞击", "Charm broke the impact"],
  hit: ["撞击！潮头逼近", "Impact! The tide is closing"],
  clear: ["甩开一段潮头", "Clear water gained"],
  turn: ["压弯成功", "Clean turn"],
  wrongTurn: ["错过弯口", "Missed the turn"],
} as const;

export function EscapeSignals({ run, en }: { run: EscapeHud; en: boolean }) {
  const turning = run.bend !== 0;
  const soon = turning ? run.turnNow : run.secondsToThreat <= 0.8;
  const cue = turning
    ? run.bend < 0 ? { icon: "↰", text: en ? (soon ? "Steer left" : "Left bend ahead") : (soon ? "向左打舵" : "前方左弯") }
                   : { icon: "↱", text: en ? (soon ? "Steer right" : "Right bend ahead") : (soon ? "向右打舵" : "前方右弯") }
    : run.threat === "boom"
    ? { icon: "↑", text: en ? "Jump the raft" : "跃过木排" }
    : run.threat === "beam"
      ? { icon: "↓", text: en ? "Duck the beam" : "压舱过梁" }
      : { icon: "↔", text: en ? "Dodge the reef" : "换道避礁" };
  const showCue = turning ? run.secondsToBend <= 4.2 : run.threat && run.secondsToThreat <= 3.9;
  return <>
    {showCue && <div className={s.escapeCue} data-now={soon} data-turn={turning}>
      <b aria-hidden="true">{cue.icon}</b>
      <span>{cue.text}</span><small>{soon ? (en ? "NOW" : "现在") : `${turning ? run.bendDistance : run.threatDistance} m`}</small>
    </div>}
    {run.event && <div key={run.eventId} className={s.escapeSignal} data-hit={run.event === "hit" || run.event === "wrongTurn"} role="status">
      {callouts[run.event][en ? 1 : 0]}
    </div>}
    <div className={s.lanes} aria-label={en ? `Current channel ${run.lane + 2} of 3` : `当前第 ${run.lane + 2} 水道`}>
      {[-1, 0, 1].map(lane => <i key={lane} data-active={lane === run.lane} />)}
    </div>
  </>;
}
