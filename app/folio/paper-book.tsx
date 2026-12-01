"use client";

import {useRef,type CSSProperties} from "react";
import {leaves} from "./leaves";
import s from "./folio.module.css";

type Props={index:number;open:boolean;yaw:number;pitch:number;scale:number;rotate:(x:number,y:number)=>void;activate:()=>void;label:string};

// The DOM book retains depth, folding and direct manipulation when WebGL is unavailable.
export function PaperBook({index,open,yaw,pitch,scale,rotate,activate,label}:Props){
  const drag=useRef<{x:number;y:number;distance:number}|null>(null);
  const skip=useRef(false);
  return <button className={s.paperCamera} aria-label={label}
    onPointerDown={e=>{if(!e.isPrimary)return;drag.current={x:e.clientX,y:e.clientY,distance:0};skip.current=false;e.currentTarget.setPointerCapture(e.pointerId)}}
    onPointerMove={e=>{const p=drag.current;if(!p)return;const x=e.clientX-p.x,y=e.clientY-p.y;p.distance+=Math.hypot(x,y);p.x=e.clientX;p.y=e.clientY;
      if(p.distance>4){skip.current=true;rotate(x*.5,-y*.35)}}}
    onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{skip.current=true;drag.current=null}}
    onClick={()=>{if(!skip.current)activate();skip.current=false}}>
    <span className={s.paperObject} style={{"--turn":yaw+"deg","--pitch":pitch+"deg","--scale":scale,"--fold":open?"-159deg":"0deg","--raise":open?"-69deg":"0deg","--art":`url("${leaves[index].image}")`,"--slide":open?"0%":"-50%"} as CSSProperties}>
      <span className={s.paperBlock}/><span className={s.paperLeaf}><span className={s.outerPrint}/><span className={s.innerPrint}/></span>
      <span className={s.paperPop} />
    </span>
  </button>;
}
