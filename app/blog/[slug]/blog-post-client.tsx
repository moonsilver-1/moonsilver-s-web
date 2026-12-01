"use client";

import Link from "next/link";
import {useSiteLanguage} from "../../components/language-provider";
import { SceneReturn } from "../../components/scene-return";
import type {BlogPost} from "../../lib/blog-content";

export default function BlogPostClient({post}:{post:BlogPost}){
  const {language}=useSiteLanguage(),en=language==="en";
  const date=new Intl.DateTimeFormat(en?"en-US":"zh-CN",{year:"numeric",month:"long",day:"numeric"}).format(new Date(post.publishedAt));
  return <article className="journal-leaf">
    <Link href="/blog" className="back-link">← {en?"Journal":"日记与随笔"}</Link>
    {post.slug==="钱塘江骑车" && <span className="ms-5"><SceneReturn scene="river" /></span>}
    <header><p className="rubric"><time dateTime={post.publishedAt}>{date}</time>　/　{post.tags.join(" · ")}</p>
      <h1>{post.title}</h1>{post.excerpt!==post.title && <p className="lede">{post.excerpt}</p>}
    </header>
    <div className="article-text" dangerouslySetInnerHTML={{__html:post.content}}/>
  </article>;
}
