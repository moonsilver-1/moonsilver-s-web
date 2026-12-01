"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import SearchBar from "@/app/components/search-bar";
import { useSiteLanguage } from "@/app/components/language-provider";

import MiniRunnerClient from "./mini-runner/mini-runner-client";

type Entry = {
  href: string;
  title: { zh: string; en: string };
  description: { zh: string; en: string };
  note: { zh: string; en: string };
};

const entries: Entry[] = [
  {
    href: "/fun/tide-run",
    title: { zh: "钱塘江夜航", en: "Tide Run" },
    description: { zh: "越过木排，压弯逃潮。途中接听求救信号，或者单独挑战十五道航门的计时赛。", en: "Jump rafts and bank into bends ahead of the tide. Answer a harbor distress call or try the fifteen-gate time trial." },
    note: { zh: "3D 竞速", en: "3D racing" },
  },
  {
    href: "/fun/tide-run/harbor",
    title: { zh: "夜港搜救", en: "Harbor Rescue" },
    description: { zh: "驾驶两座救援艇，用声呐找人，自己规划绕礁和返港的路线。", en: "Scan the harbor for survivors and plot a route home with room for two passengers." },
    note: { zh: "自由航行", en: "Free navigation" },
  },
  {
    href: "/fun/jobti",
    title: { zh: "Jobti", en: "Jobti" },
    description: { zh: "随便答几道题看看你适合干什么", en: "Answer a few questions and see what fits you" },
    note: { zh: "测试", en: "Test" },
  },
  {
    href: "/fun/2048",
    title: { zh: "2048", en: "2048" },
    description: { zh: "没事滑两下合成大数字", en: "Swipe around and chase bigger numbers" },
    note: { zh: "游戏", en: "Game" },
  },
  {
    href: "/fun/tetris",
    title: { zh: "俄罗斯方块", en: "Tetris" },
    description: { zh: "经典老游戏堆高了就消", en: "Old school stacking and clearing" },
    note: { zh: "游戏", en: "Game" },
  },
  {
    href: "/fun/birthday",
    title: { zh: "生日", en: "Birthday" },
    description: { zh: "看看朋友们的生日都在哪天", en: "Keep track of when friends were born" },
    note: { zh: "日历", en: "Calendar" },
  },
  {
    href: "/fun/mahjong",
    title: { zh: "湖州麻将", en: "Huzhou Mahjong" },
    description: { zh: "湖州本地玩法白板当万能牌", en: "Huzhou style mahjong with wildcards" },
    note: { zh: "游戏", en: "Game" },
  },
  {
    href: "/fun/weiqi",
    title: { zh: "围棋", en: "Go" },
    description: { zh: "在线双人对弈黑白交", en: "Online two-player Go" },
    note: { zh: "游戏", en: "Game" },
  },
  // {
  //   href: "/fun/wolf-chicken",
  //   title: { zh: "狼鸡杀", en: "Wolf Chicken" },
  //   description: { zh: "猎奇小游戏", en: "Card game with friends' memes" },
  //   note: { zh: "桌游", en: "Card Game" },
  // },
  {
    href: "/fun/oracle",
    title: { zh: "猜大学", en: "University Oracle" },
    description: { zh: "想一所大学我来猜", en: "Think of a university, I'll guess it" },
    note: { zh: "游戏", en: "Game" },
  },
  {
    href: "/fun/xigai",
    title: { zh: "习概刷题", en: "Xigai Quiz" },
    description: { zh: "969 道单选多选判断，刷题 / 错题 / 模拟考", en: "969 MCQ/TF questions, drill & mock exam" },
    note: { zh: "复习", en: "Study" },
  },
];

const interEasterEggKeywords = ["inter"];

function normalize(value: string) {
  return value.trim().toLowerCase();
}

function matchesHiddenKeyword(query: string, keywords: string[]) {
  return keywords.includes(query);
}

export default function FunPage() {
  const { language } = useSiteLanguage();
  const [runnerOpen,setRunnerOpen]=useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const normalizedQuery = normalize(searchQuery);
  const showInterEasterEgg = matchesHiddenKeyword(normalizedQuery, interEasterEggKeywords);

  const copy =
    language === "en"
      ? {
          label: "Entertainment",
          title: "Fun",
          description: "Take a boat out on the Qiantang, or pull up a chair for a board game.",
          search: "Search games...",
          empty: "No matching games found.",
          footer: "Pick one and go",
          easterEggAria: "Inter easter egg",
        }
      : {
          label: "娱乐",
          title: "Fun",
          description: "去钱塘江上跑一圈，或拉把椅子坐下对弈。",
          search: "搜点东西...",
          empty: "没找到相关的",
          footer: "随便挑一个玩玩",
          easterEggAria: "国米彩蛋",
        };

  const filteredEntries = useMemo(() => {
    if (!normalizedQuery) {
      return entries;
    }

    return entries.filter((entry) => {
      const haystack = [entry.title[language], entry.description[language], entry.note[language]].join(" ").toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [language, normalizedQuery]);

  const en=language==="en";
  return <div className="leaf-page">
    <section className="section-opening"><div>
      <h1>{en?"Playroom":"来玩一局"}</h1><p>{copy.description}</p>
      <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder={copy.search}/></div>
      <Link href="/fun/tide-run" aria-label={en?"Play Tide Run":"玩钱塘江夜航"} style={{border:0,margin:0}}>
        <Image src="/folio/tide-run.webp" alt="" width={920} height={535} unoptimized />
      </Link></section>
    {showInterEasterEgg && <aside className="note-sheet" aria-label={copy.easterEggAria}>FORZA INTER · Two stars, one faith.</aside>}
    <div className="work-index">{filteredEntries.map(entry=><Link href={entry.href} key={entry.href}>
      <small>{entry.note[language]}</small><div><h2>{entry.title[language]}</h2><p>{entry.description[language]}</p></div><i>↗</i>
    </Link>)}</div>
    {!filteredEntries.length && <p>{copy.empty}</p>}
    <details className="runner-sheet" onToggle={e=>setRunnerOpen(e.currentTarget.open)}><summary>{en?"Play the runner":"打开跑酷小游戏"}</summary>{runnerOpen && <MiniRunnerClient/>}</details>
  </div>;
}
