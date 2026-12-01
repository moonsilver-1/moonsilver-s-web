"use client";

import { useRef, type CSSProperties } from "react";
import { goMoves, leaves } from "./leaves";
import s from "./folio.module.css";

type Props = {
  index: number;
  step: number;
  open: boolean;
  yaw: number;
  pitch: number;
  scale: number;
  rotate: (x: number, y: number) => void;
  turnPage: () => void;
  read: () => void;
  act: () => void;
  label: string;
};

export function PaperBook({ index, step, open, yaw, pitch, scale, rotate, turnPage, read, act, label }: Props) {
  const drag = useRef<{ id: number; x: number; y: number; distance: number; page?: string } | null>(null);
  const angle = step * Math.PI / 2;
  const style = {
    "--turn": yaw + "deg", "--pitch": pitch + "deg", "--scale": scale,
    "--fold": open ? "-159deg" : "0deg", "--raise": open ? "-69deg" : "0deg",
    "--art": `url("${leaves[index].image}")`, "--slide": open ? "0%" : "-50%",
    "--rider-x": (50 + 24 * Math.sin(angle)) + "%", "--wheel": -step * 185 + "deg",
    "--bearing": step * 60 + "deg",
  } as CSSProperties;

  return <div className={s.paperCamera} role="img" aria-label={label}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) { drag.current = null; return; }
      const page = (event.target as Element).closest<HTMLElement>("[data-page]")?.dataset.page;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0, page };
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      const p = drag.current;
      if (!p || p.id !== event.pointerId) return;
      const x = event.clientX-p.x, y = event.clientY-p.y;
      p.distance += Math.hypot(x,y); p.x = event.clientX; p.y = event.clientY;
      if (p.distance > 4) rotate(x*.5, -y*.35);
    }}
    onPointerUp={event => {
      const p = drag.current;
      drag.current = null;
      if (!p || p.id !== event.pointerId || p.distance > 4 || !p.page) return;
      if (!open) turnPage();
      else if (p.page === "print") read();
      else act();
    }}
    onPointerCancel={() => { drag.current = null; }}>
    <span className={s.paperObject} style={style}>
      <span className={s.paperBlock} data-page="scene" />
      <span className={s.paperLeaf} data-page="print"><span className={s.outerPrint}/><span className={s.innerPrint}/></span>
      {open && <>
        <span className={s.paperPop} data-page="scene"/>
        <span className={s.miniature} data-page="scene">
          {index===0 && <span className={s.bicycle}><i/><b/><i/></span>}
          {index===1 && <span className={s.goGrid}>
            {goMoves.slice(0,step%(goMoves.length+1)).map(([x,y])=>
              <i key={x+","+y} style={{left:x*12.5+"%",top:y*12.5+"%"}}/>)}
          </span>}
          {index===2 && <span className={s.antenna}><i/></span>}
        </span>
      </>}
    </span>
  </div>;
}
