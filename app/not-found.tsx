"use client";

import Link from "next/link";
import {useSiteLanguage} from "./components/language-provider";

export default function NotFound(){
  const {language}=useSiteLanguage(),en=language==="en";
  return <div className="leaf-page"><section className="section-opening">
    <div><p className="rubric">404</p><h1>{en?"Page missing":"这一页找不到了"}</h1>
    <Link href="/">{en?"Return to the book":"回到立体书"} ↗</Link></div>
  </section></div>;
}
