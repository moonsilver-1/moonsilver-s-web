"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { useSiteLanguage } from "../components/language-provider";
import { chapters } from "./chapters";
import { filmFraming } from "./framing";
import { visitRiverbank } from "./riverbank-view";
import "./cinema.css";

export default function Cinema() {
  const {language} = useSiteLanguage();
  const en = language === "en";
  const walk = useRef<HTMLDivElement>(null);
  useEffect(() => visitRiverbank(walk.current!), []);

  return <div className="river-walk" ref={walk}>
    {chapters.map((place, index) => {
      const text = place[language];
      const Heading = index === 0 ? "h1" : "h2";
      const next = chapters[index + 1];
      return <section key={place.id} id={place.id} className="river-place"
        aria-labelledby={place.id + "-title"} style={{"--shore-gravity": filmFraming[index].gravity * 100 + "%"} as CSSProperties}>
        <div className="shore-plate">
          <Image src={place.image} alt={text.alt} fill unoptimized sizes="100vw" preload={index === 0} draggable={false}/>
        </div>
        <div className="shore-surface" aria-hidden="true" />
        <div className="shore-shade" aria-hidden="true"/>
        <Link href={place.href} className="shore-object" tabIndex={-1} aria-hidden="true" prefetch={false}>
          <span>{text.action} ↗</span>
        </Link>
        <div className="shore-copy">
          {text.note && <p className="shore-date">{text.note}</p>}
          <Heading id={place.id + "-title"}>{text.title}</Heading>
          {index === 0 ? <blockquote>{en ? "“" : "「"}{text.body}{en ? "”" : "」"}</blockquote> : <p>{text.body}</p>}
          <Link href={place.href} className="shore-enter">{text.action}<span aria-hidden="true">↗</span></Link>
        </div>
        {next && <a className="shore-next" href={"#" + next.id}>{text.next}<span aria-hidden="true">↓</span></a>}
      </section>;
    })}
    <footer className="shore-footer"><span>© Moonsilver</span><Link href="/my">{en ? "About me" : "关于我"} ↗</Link></footer>
  </div>;
}
