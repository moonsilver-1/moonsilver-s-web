"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useSiteLanguage } from "./language-provider";
import { isMuted,setMuted,subscribeSound } from "../lib/reading-sound";

export function SiteFooter(){
  const path=usePathname(),{language}=useSiteLanguage(),en=language==="en";
  const muted=useSyncExternalStore(subscribeSound,isMuted,()=>false);
  if(path==="/")return null;
  return <footer className="colophon"><span>© {new Date().getFullYear()} Moonsilver</span>
    <a href="https://www.johnlin.top/">John Lin ↗</a><a href="https://www.hdu-wiki.cn/">HDU Wiki ↗</a>
    <button aria-pressed={!muted} onClick={()=>setMuted(!muted)}>{en?"Sound":"音效"} {muted?(en?"off":"关"):(en?"on":"开")}</button>
    <button onClick={()=>window.scrollTo({top:0,behavior:"smooth"})}>{en?"Top":"页首"} ↑</button>
  </footer>;
}
