"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect,useRef,useState } from "react";
import { useSiteLanguage } from "../components/language-provider";
import { PaperBook } from "./paper-book";
import { leaves } from "./leaves";
import type { mountBook } from "./book";
import s from "./folio.module.css";

export default function Folio(){
  const {language}=useSiteLanguage(),en=language==="en";
  const router=useRouter();
  const [index,setIndex]=useState(0),[opened,setOpened]=useState(true),[live,setLive]=useState(false);
  const [view,setView]=useState({yaw:15,pitch:38,scale:1});
  const canvas=useRef<HTMLCanvasElement>(null);
  const model=useRef<ReturnType<typeof mountBook>|null>(null);
  const current=useRef(0);
  const openRef=useRef(true);
  const leaf=leaves[index],copy=leaf[language];
  useEffect(()=>{
    const el=canvas.current;
    if(!el)return;
    let active=true;
    function lost(){setLive(false);model.current?.dispose();model.current=null;}
    el.addEventListener("webglcontextlost",lost);
    Promise.all([import("./book"),Promise.all(leaves.map(async item=>{
      const img=new Image();img.src=item.image;await img.decode();return img;
    }))]).then(([{mountBook},images])=>{
      if(!active)return;
      model.current=mountBook(el,images,(target:number)=>router.push(leaves[target].href),()=>{openRef.current=true;setOpened(true);});
      model.current.select(current.current);if(!openRef.current)model.current.setOpen(false);setLive(true);
    }).catch(()=>{if(active)setLive(false)});
    return ()=>{active=false;el.removeEventListener("webglcontextlost",lost);model.current?.dispose();model.current=null;};
  },[router]);
  function select(target:number){
    const next=(target+leaves.length)%leaves.length;
    openRef.current=true;current.current=next;setIndex(next);model.current?.select(next);model.current?.setOpen(true);setOpened(true);
  }
  return <div className={s.home} lang={en?"en":"zh-CN"}>
    <section className={s.spread} aria-label={en?"Selected works":"选页"}>
      <div className={s.story} aria-live="polite">
        <p className={s.dateline}><span>{copy.type}</span><i/>{copy.date}</p>
        <h1>{copy.lines.map(line=><span key={line}>{line}</span>)}</h1>
        <div className={s.translation} lang={en?"zh-CN":"en"}>{copy.subtitle}</div>
        <p className={s.excerpt}>{copy.text}</p>
        <Link className={s.read} href={leaf.href}>{copy.action}<span aria-hidden="true">↗</span></Link>
      </div>
      <figure className={s.stage}>
        <div className={s.viewport}>
          {!live && <PaperBook index={index} open={opened} {...view} rotate={(x,y)=>setView(v=>({...v,yaw:v.yaw+x,pitch:Math.max(8,Math.min(76,v.pitch+y))}))}
            activate={()=>{if(opened)router.push(leaf.href);else {openRef.current=true;setOpened(true);}}} label={en?"Rotate the book, or tap to enter":"拖动立体书，轻点进入作品"}/>}
          <canvas ref={canvas} data-live={live} aria-label={en?"Interactive pop-up book":"可旋转的立体书"} />
        </div>
        <figcaption>
          <span>{en?"Drag to orbit · Click the model to enter":"拖动环绕 · 点模型进入作品"}</span>
          <div><button onClick={()=>{if(model.current)model.current.turn();else setView(v=>({...v,yaw:v.yaw+30}));}}>{en?"Rotate":"转动"}</button>
          <button onClick={()=>{openRef.current=!opened;model.current?.setOpen(!opened);setOpened(!opened)}}>{opened?(en?"Close book":"合书"):(en?"Open book":"展开")}</button>
          <button aria-label={en?"Zoom in":"放大"} onClick={()=>{if(model.current)model.current.zoom(.84);else setView(v=>({...v,scale:Math.min(1.65,v.scale*1.18)}));}}>＋</button>
          <button aria-label={en?"Zoom out":"缩小"} onClick={()=>{if(model.current)model.current.zoom(1.19);else setView(v=>({...v,scale:Math.max(.65,v.scale*.84)}));}}>−</button>
          <button onClick={()=>{model.current?.reset();setView({yaw:15,pitch:38,scale:1});}}>{en?"Reset":"复位"}</button></div>
        </figcaption>
      </figure>
    </section>
    <footer className={s.footer}>
      <div className={s.folio}><em>{String(index+1).padStart(2,"0")}</em><span>/ 03</span></div>
      <nav className={s.contents} aria-label={en?"Select a work":"选择作品"}>{leaves.map((item,i)=><button key={item.href} aria-current={index===i?"page":undefined} onClick={()=>select(i)}>{item[language].short}</button>)}</nav>
      <div className={s.arrows}><button aria-label={en?"Previous work":"上一件作品"} onClick={()=>select(index-1)}>←</button><button aria-label={en?"Next work":"下一件作品"} onClick={()=>select(index+1)}>→</button></div>
    </footer>
  </div>;
}
