"use client";

import Link from "next/link";
import localFont from "next/font/local";
import { usePathname } from "next/navigation";
import { useSiteLanguage } from "./language-provider";
import { useThemeMode } from "../lib/use-theme-mode";

const signature = localFont({
  src: "./moonsilver-signature.woff2",
  weight: "400",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Segoe Script", "cursive"],
});

const links=[
  ["/blog","日记","Journal"],["/study/mimo-radar","笔记","Notes"],
  ["/fun","游戏","Play"],["/my","关于我","About"],
];

export function SiteNavbar(){
  const path=usePathname();
  const {language,toggleLanguage}=useSiteLanguage();
  const theme=useThemeMode(),en=language==="en";
  function toggleTheme(){
    const next=document.documentElement.dataset.theme==="dark"?"light":"dark";
    document.documentElement.dataset.theme=next;
    localStorage.setItem("site-theme",next);
  }
  return <header className="masthead">
    <Link href="/" aria-label={en ? "Moonsilver home" : "Moonsilver 首页"} className="signature">
      <svg className="signature-lamb" aria-hidden="true" viewBox="32 55 1174 1174">
        <use href="/moonsilver-lamb.svg#moon-lamb" />
      </svg>
      <span className={`signature-name ${signature.className}`} aria-hidden="true">Moonsilver</span>
    </Link>
    <nav aria-label={en?"Site navigation":"全站目录"}>{links.map(([href,zh,eng])=><Link key={href} href={href} aria-current={path===href || path.startsWith(href+"/")?"page":undefined}>{en?eng:zh}</Link>)}</nav>
    <div className="mast-actions"><button onClick={toggleTheme} aria-label={en?"Switch reading light":"切换阅读灯光"}>{theme==="dark"?"☼":"☾"}</button>
    <button onClick={toggleLanguage} aria-label={en?"切换到中文":"Switch to English"}>{en?"中文":"English"}</button></div>
  </header>;
}
