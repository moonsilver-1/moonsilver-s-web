"use client";
import { useSiteLanguage } from "../components/language-provider";
import type { BlogPost } from "../lib/blog-content";
import BlogContentClient from "./blog-content-client";

export default function BlogPageClient({posts}:{posts:BlogPost[]}){
  const {language}=useSiteLanguage(),en=language==="en";
  return <div className="leaf-page">
    <header className="section-opening"><div><p className="rubric">Moonsilver · Journal</p>
      <h1>{en?"The journal":"日记与随笔"}</h1><p>{en?"Notes from the riverbank, the classroom and the road.":"江边骑车，课堂内外，还有路上记下来的事。"}</p></div>
      <img src="/folio/river.webp" width="720" height="724" alt=""/></header>
    <BlogContentClient posts={posts}/>
  </div>;
}
