"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSiteLanguage } from "@/app/components/language-provider";
import { schools, searchDirectory, source } from "./oracle-data";
import { nextQuestion, regions, remaining, type Clue, type Question, type School, type Step } from "./oracle-engine";
import s from "./oracle.module.css";

const english: Record<string, string> = {
  华北: "North China", 东北: "Northeast", 华东: "East China", 华中: "Central China",
  华南: "South China", 西南: "Southwest", 西北: "Northwest",
  北京: "Beijing", 天津: "Tianjin", 河北: "Hebei", 山西: "Shanxi", 内蒙古: "Inner Mongolia",
  辽宁: "Liaoning", 吉林: "Jilin", 黑龙江: "Heilongjiang", 上海: "Shanghai", 江苏: "Jiangsu",
  浙江: "Zhejiang", 安徽: "Anhui", 福建: "Fujian", 江西: "Jiangxi", 山东: "Shandong", 河南: "Henan",
  湖北: "Hubei", 湖南: "Hunan", 广东: "Guangdong", 广西: "Guangxi", 海南: "Hainan", 重庆: "Chongqing",
  四川: "Sichuan", 贵州: "Guizhou", 云南: "Yunnan", 西藏: "Tibet", 陕西: "Shaanxi", 甘肃: "Gansu",
  青海: "Qinghai", 宁夏: "Ningxia", 新疆: "Xinjiang", 本科: "Undergraduate", 专科: "Junior college",
  公办: "Public", 民办: "Private", 合作办学: "Jointly run", 境外高校在琼办学: "Overseas institution in Hainan",
  其他结尾: "A different ending", "∅": "The name has already ended",
};

function label(value: string, en: boolean): string {
  if (value === "yes") return en ? "Yes" : "有";
  if (value === "no") return en ? "No" : "没有";
  if (value === "∅") return en ? english[value] : "校名已经结束";
  return en ? english[value] ?? value : value;
}

function clueTitle(clue: Clue, en: boolean) {
  switch (clue.kind) {
    case "region": return en ? "Which part of mainland China is it in?" : "这所学校在中国大陆的哪个地区？";
    case "province": return en ? "Which province or municipality is it in?" : "它登记在哪个省、自治区或直辖市？";
    case "city": return en ? "Which locality is the school registered in?" : "它在名录里的所在地是哪里？";
    case "level": return en ? "What is the school’s listed level?" : "这所学校的办学层次是什么？";
    case "ownership": return en ? "How is this school run?" : "这所学校属于哪种办学性质？";
    case "suffix": return en ? "How does its full Chinese name end?" : "它的中文全称以什么结尾？";
    case "length": return en ? "How many Chinese characters are in its full name?" : "正式校名一共有几个汉字？";
    case "word": return en ? "Does its Chinese name contain “" + clue.token + "”?" : "正式校名里有“" + clue.token + "”吗？";
    case "letter": {
      if (clue.index===0) return en ? "What is the first Chinese character in its name?" : "正式校名开头的第一个字是什么？";
      if (clue.prefix) return en ? "Which character follows “" + clue.prefix + "”?" : "校名开头的“" + clue.prefix + "”后面接哪个字？";
      return en ? "What is Chinese character " + (clue.index + 1) + " in its full name?" : "正式校名从左往右，第 " + (clue.index + 1) + " 个汉字是什么？";
    }
  }
}

function clueHint(clue: Clue, en: boolean) {
  if (clue.kind === "region" || clue.kind === "province" || clue.kind === "city")
    return en ? "Use the location in the Ministry of Education register. For a branch campus, use the registered school." : "以教育部名录中的学校所在地为准。异地校区按学校登记地作答。";
  if (clue.kind === "level") return en ? "Use the institution’s level, even if your own programme was at another level." : "按学校整体的办学层次回答。一所本科学校也可能招收专科生。";
  if (clue.kind === "suffix") return en ? "Select the longest matching ending in the official Chinese name." : "选与全称匹配的最长一项。例如“某某职业技术学院”选“职业技术学院”。";
  if (clue.kind === "length" || clue.kind === "letter") return en ? "Count Chinese characters only. Include words inside parentheses and ignore punctuation." : "只数汉字，括号里的汉字也算，标点不算。";
  if (clue.kind === "word") return en ? "Use the full Chinese name on the register." : "按名录上的中文全称回答。";
  return en ? "If you are unsure, skip this clue." : "拿不准就跳过，当前学校都会保留。";
}

function schoolDetail(school: School, en: boolean) {
  return [...new Set([label(school.province, en), label(school.city, en), label(school.level, en),
    school.ownership && label(school.ownership, en)].filter(Boolean))].join(" · ");
}

function Directory({ pool, en, onPick }: { pool: readonly School[]; en: boolean; onPick?: (school: School) => void }) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const results = useMemo(() => searchDirectory(pool, query), [pool, query]);
  return <div className={s.directory}>
    <label className={s.searchLabel}>{en ? "Search by school name, alias or school code" : "按校名、简称或学校标识码搜索"}
      <input type="search" value={query} onChange={e => { setQuery(e.target.value); setLimit(12); }}
        placeholder={en ? "e.g. 北大 or PKU" : "例如 北京大学、北大"} />
    </label>
    <p className={s.resultCount} aria-live="polite">{en ? results.length + " matches" : "找到 " + results.length + " 所"}</p>
    {results.length === 0
      ? <p>{en ? "Try part of the official Chinese name. Only registered mainland institutions in this edition appear here." : "可以试试正式中文校名中的几个字。本名录收录中国大陆普通高校。"}</p>
      : <ul className={s.schools}>{results.slice(0, limit).map(school => <li key={school.id}>
        {onPick ? <button type="button" onClick={() => onPick(school)}><strong>{school.name}</strong><small>{schoolDetail(school, en)}</small></button>
          : <div><strong>{school.name}</strong><small>{schoolDetail(school, en)}</small></div>}
      </li>)}</ul>}
    {results.length > limit && <button className={s.textButton} type="button" onClick={() => setLimit(n => n + 24)}>{en ? "Show more schools" : "显示更多学校"}</button>}
  </div>;
}

function Answers({ question, en, onAnswer }: { question: Question; en: boolean; onAnswer: (choice: string | null) => void }) {
  const [selected, setSelected] = useState("");
  if (question.choices.length > 10) return <form className={s.chooseForm} onSubmit={event => { event.preventDefault(); if (selected) onAnswer(selected); }}>
    <label>{en ? "Choose your answer" : "选择答案"}<select value={selected} onChange={e => setSelected(e.target.value)}>
      <option value="">{en ? "Select an option…" : "请选择…"}</option>
      {question.choices.map(value => <option key={value} value={value}>{label(value, en)}</option>)}
    </select></label>
    <button className={s.primary} disabled={!selected}>{en ? "Use this clue" : "确认这条线索"}</button>
  </form>;

  return <div className={s.answers}>{question.choices.map(value =>
    <button type="button" className={s.option} key={value} onClick={() => onAnswer(value)}>
      <span>{label(value, en)}</span>
      {question.clue.kind === "region" && <small>{regions[value].map(p => label(p, en)).join(en ? ", " : "、")}</small>}
    </button>)}</div>;
}

export function OracleClient() {
  const { language } = useSiteLanguage(), en = language === "en";
  const [started, setStarted] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [proposed, setProposed] = useState<School | null>(null);
  const [winner, setWinner] = useState<{school: School; guessed: boolean} | null>(null);
  const [introList, setIntroList] = useState(false);
  const [showList, setShowList] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const pool = useMemo(() => remaining(schools, steps), [steps]);
  const guess = proposed ?? (pool.length === 1 ? pool[0] : null);
  const question = useMemo(() => started && !winner && !guess ? nextQuestion(pool, steps) : null, [started, winner, guess, pool, steps]);
  const clueCount = steps.filter(step => step.kind === "answer").length;
  const phase = !started ? "intro" : winner ? "won" : guess ? "guess" : !pool.length ? "empty" : question ? "clue" : "search";

  useEffect(() => { if (started) heading.current?.focus({preventScroll:true}); }, [phase, steps.length, started]);

  function reset() {
    setSteps([]); setWinner(null); setProposed(null); setIntroList(false); setShowList(false); setStarted(true);
  }
  function changeLog(next: Step[]) {
    setSteps(next); setProposed(null); setWinner(null); setShowList(false);
  }

  const chooseSchool = (school: School) => { setWinner({school, guessed:false}); setShowList(false); };
  const number = (n: number) => n.toLocaleString(en ? "en-US" : "zh-CN");
  const lastRelease = steps.map(step => step.kind).lastIndexOf("release");

  return <div className={s.page} lang={en ? "en" : "zh-CN"}>
    <header className={s.header}>
      <Link href="/fun" className={s.back}>← {en ? "Fun" : "趣味"}</Link>
      <h1>{en ? "University Guesser" : "猜大学"}</h1>
      <p>{en ? "Think of a mainland Chinese college or university. Let me find it from the clues you know." : "心里想好一所中国大陆普通高校，让我根据你知道的线索猜出它。"}</p>
    </header>

    <div className={s.layout}>
      <section className={s.stage} aria-label={en ? "University guessing game" : "猜校问答"}>
        {phase === "intro" && <>
          <h2>{en ? "Have a school in mind?" : "想好是哪所学校了吗？"}</h2>
          <p>{en ? "Both undergraduate institutions and junior colleges are included. Skip any clue or go back to change an answer." : "本科和专科都可以。不确定的题可以跳过，答过的线索也能改。"}</p>
          <button className={s.primary} type="button" onClick={reset}>{en ? "Start guessing" : "开始猜校"} <span aria-hidden="true">→</span></button>
          <button className={s.textButton} type="button" aria-expanded={introList} onClick={() => setIntroList(!introList)}>
            {en ? "Check the school directory" : "查查我的学校是否收录"} {introList ? "−" : "+"}</button>
          {introList && <Directory pool={schools} en={en}/>}
        </>}

        {phase === "clue" && question && <>
          <p className={s.eyebrow}>{en ? "Clue " + (clueCount + 1) : "第 " + (clueCount + 1) + " 条线索"}</p>
          <h2 ref={heading} tabIndex={-1}>{clueTitle(question.clue, en)}</h2>
          <p>{clueHint(question.clue, en)}</p>
          <Answers key={question.key} question={question} en={en} onAnswer={answer => changeLog([...steps, {kind:"answer", question, answer}])}/>
          <div className={s.actions}>
            <button className={s.quiet} onClick={() => changeLog([...steps, {kind:"answer", question, answer:null}])}>{en ? "I’m not sure · Skip" : "不确定，跳过"}</button>
            {pool.length <= 8 && <button className={s.textButton} onClick={() => setProposed(pool[0])}>{en ? "Take a guess now" : "现在猜一所"} →</button>}
          </div>
        </>}

        {phase === "guess" && guess && <>
          <p className={s.eyebrow}>{en ? "My guess" : "我猜是"}</p>
          <h2 ref={heading} tabIndex={-1} className={s.schoolName}>{guess.name}</h2>
          <p>{schoolDetail(guess,en)}</p>
          <div className={s.actions}>
            <button className={s.primary} onClick={() => setWinner({school:guess,guessed:true})}>{en ? "That’s it" : "猜中了"}</button>
            <button className={s.quiet} onClick={() => changeLog([...steps, {kind:"reject", school:guess}])}>{en ? "Different school" : "不是这所"}</button>
          </div>
        </>}

        {phase === "won" && winner && <>
          <p className={s.eyebrow}>{winner.guessed ? (en ? "Correct guess" : "猜中了") : (en ? "Found in the directory" : "已从候选中找到")}</p>
          <h2 ref={heading} tabIndex={-1} className={s.schoolName}>{winner.school.name}</h2>
          <p>{schoolDetail(winner.school,en)}</p>
          <button className={s.primary} onClick={reset}>{en ? "Play again" : "再想一所"} <span aria-hidden="true">→</span></button>
        </>}

        {phase === "empty" && <>
          <h2 ref={heading} tabIndex={-1}>{en ? "Let’s revisit a clue" : "换一条线索，再找找"}</h2>
          <p>{en ? "Every school matching these clues has been ruled out. Edit a clue in the notebook, or set the clues aside and keep the rejected schools excluded." : "符合当前线索的学校都被排除了。可以在记录里修改答案，也可以放下这组线索，继续查找其余学校。"}</p>
          <button className={s.primary} onClick={() => changeLog([...steps,{kind:"release"}])}>{en ? "Continue with the remaining schools" : "在其余学校中继续"}</button>
        </>}

        {phase === "search" && <>
          <h2 ref={heading} tabIndex={-1}>{en ? "Which name looks familiar?" : "看看哪个校名熟悉"}</h2>
          <p>{en ? "These schools still fit your answers. Select yours, or change a clue in the notebook." : "这些学校都符合已知线索。选出你想到的那所，或者回到线索记录修改答案。"}</p>
          <Directory pool={pool} en={en} onPick={chooseSchool}/>
        </>}

        {phase === "clue" && pool.length > 1 && <div className={s.shortlist}>
          <button type="button" className={s.textButton} aria-expanded={showList} onClick={()=>setShowList(!showList)}>
            {en ? "Browse the " + number(pool.length) + " remaining schools" : "查看剩余 " + number(pool.length) + " 所候选"} {showList ? "−" : "+"}
          </button>
          {showList && <Directory key={steps.length} pool={pool} en={en} onPick={chooseSchool}/>}
        </div>}
      </section>

      <aside className={s.notebook}>
        <p className={s.eyebrow}>{started ? (en ? "Remaining schools" : "当前候选") : (en ? "Schools in the directory" : "收录学校")}</p>
    <div className={s.count} aria-live="polite">{number(winner ? 1 : pool.length)} <small>{en ? (winner || pool.length===1 ? "school" : "schools") : "所"}</small></div>
        {started && <div className={s.history}>
          <h3>{en ? "Clue notebook" : "线索记录"}</h3>
          {steps.length===0 ? <p>{en ? "Your answers will appear here." : "答过的题会记在这里。"}</p> :
            <ol>{steps.map((step,i) => <li key={i} className={step.kind==="answer" && i<lastRelease ? s.inactive : undefined}>
              <div>{step.kind==="answer" ? <>
                <small>{clueTitle(step.question.clue,en)}</small>
                <strong>{step.answer===null?(en?"Skipped":"已跳过"):label(step.answer,en)}</strong>
              </> : step.kind==="reject" ? <span>{en ? "Ruled out " : "已排除 "}{step.school.name}</span>
                : <span>{en ? "Set earlier clues aside" : "已放下此前线索"}</span>}</div>
              <button className={s.textButton} aria-label={(en ? "Go back to step " : "回到第 ") + (i+1) + (en ? "" : " 步")} onClick={()=>changeLog(steps.slice(0,i))}>
                {step.kind==="answer"?(en?"Edit":"修改"):(en?"Undo":"撤回")}</button>
            </li>)}</ol>}
          <div className={s.actions}>
            {steps.length>0 && <button className={s.textButton} onClick={()=>changeLog(steps.slice(0,-1))}>↶ {en ? "Undo last step" : "撤回上一步"}</button>}
            <button className={s.textButton} onClick={reset}>{en ? "Start over" : "重新开始"}</button>
          </div>
        </div>}
        <p className={s.source}>{en ? "Mainland regular higher education institutions. Ministry of Education register dated " : "中国大陆普通高等学校，名录日期 "}{source.date}{en ? ". " : "。"}
          <a href={source.url} target="_blank" rel="noreferrer">{en ? "Official register ↗" : "教育部名录 ↗"}</a>
        </p>
      </aside>
    </div>
  </div>;
}
