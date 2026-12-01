"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import SearchBar from "@/app/components/search-bar";
import { useSiteLanguage } from "@/app/components/language-provider";
import type { BlogPost } from "@/app/lib/blog-content";
import type { SiteLanguage } from "@/app/lib/site-language";

interface BlogContentClientProps {
  posts: BlogPost[];
}

const copy: Record<
  SiteLanguage,
  {
    search: string;
    readMore: string;
    emptyWithPosts: string;
    emptyWithoutPosts: string;
    dateLocale: string;
  }
> = {
  zh: {
    search: "搜索文章...",
    readMore: "阅读文章 →",
    emptyWithPosts: "没有找到匹配的文章。",
    emptyWithoutPosts: "还没有文章。去 `content/blog` 里新增一个文本文件吧。",
    dateLocale: "zh-CN",
  },
  en: {
    search: "Search posts...",
    readMore: "Read article →",
    emptyWithPosts: "No matching posts found.",
    emptyWithoutPosts: "No posts yet. Add a text file in `content/blog`.",
    dateLocale: "en-US",
  },
};

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function formatBlogDate(value: string, language: SiteLanguage) {
  return new Intl.DateTimeFormat(copy[language].dateLocale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

export default function BlogContentClient({ posts }: BlogContentClientProps) {
  const { language } = useSiteLanguage();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPosts = useMemo(() => {
    const query = normalize(searchQuery);
    if (!query) {
      return posts;
    }

    return posts.filter((post) => {
      const haystack = [post.title, post.excerpt, post.tags.join(" ")].join(" ").toLowerCase();
      return haystack.includes(query);
    });
  }, [posts, searchQuery]);

  return <section className="journal-index">
    <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder={copy[language].search}/>
    <div className="work-index">{filteredPosts.map(post=><Link key={post.slug} href={`/blog/${post.slug}`}>
      <small>{formatBlogDate(post.publishedAt,language)}</small>
      <div><h2>{post.title}</h2><p>{post.excerpt}</p></div><i>↗</i>
    </Link>)}</div>
    {!filteredPosts.length && <p>{posts.length?copy[language].emptyWithPosts:copy[language].emptyWithoutPosts}</p>}
  </section>;
}
