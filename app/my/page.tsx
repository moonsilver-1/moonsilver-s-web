"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {useSiteLanguage} from "../components/language-provider";

type LocaleText = {
  zh: string;
  en: string;
};

type StoryMilestone = {
  id: string;
  tag: LocaleText;
  title: LocaleText;
  metric: LocaleText;
  note: LocaleText;
  iconImg: string;
};

type ContestAct = {
  id: string;
  themeTitle: LocaleText;
  themeEpigraph: LocaleText;
  badgeTone: string;
  items: Array<{
    id: string;
    anchor?: string;
    level: "ams" | "national-1" | "national-2" | "national-3" | "provincial-1" | "provincial-2" | "provincial-3" | "silver" | "bronze";
    award: LocaleText;
    name: LocaleText;
    storySnippet: LocaleText;
  }>;
};

type ResearchLog = {
  id: string;
  stage: LocaleText;
  title: LocaleText;
  subtitle: LocaleText;
  narrative: LocaleText;
  stats: LocaleText;
};

const academicMilestones: StoryMilestone[] = [
  {
    id: "m_nat_scholarship",
    tag: { zh: "学业之冠", en: "Apex Honor" },
    title: { zh: "国家奖学金", en: "National Scholarship" },
    metric: { zh: "国家教育部评定 顶尖0.2%", en: "Top 0.2% by Ministry of Education" },
    note: {
      zh: "数载晨昏披星戴月，以踏实学力问鼎国家级最高荣誉学业奖项。",
      en: "Years of dedicated scholarly pursuit rewarded with the nation's premier academic honor.",
    },
    iconImg: "/images/badges/shield.jpg",
  },
  {
    id: "m_comp_eval",
    tag: { zh: "知行合一", en: "Comprehensive" },
    title: { zh: "综合测评专业第一", en: "1st in Comprehensive Evaluation" },
    metric: { zh: "总评 104.77 排名 1/756", en: "Score 104.77   Rank 1/756" },
    note: {
      zh: "不唯分数，兼修科技竞赛、社会实践与思想品格，立德笃行。",
      en: "Synthesizing academics, competitive research, and social engagement.",
    },
    iconImg: "/images/badges/growth.jpg",
  },
  {
    id: "m_gpa",
    tag: { zh: "格物致知", en: "Academic Rigor" },
    title: { zh: "平均学分绩点 4.61 / 5", en: "Cumulative GPA 4.61 / 5" },
    metric: { zh: "前三年专业排名 4/249", en: "Rank 4/249 in Major" },
    note: {
      zh: "在自动化新工科实验班的高压专业课中，保持全学科卓越与严谨自律。",
      en: "Maintaining exceptional rigor across complex automation engineering curricula.",
    },
    iconImg: "/images/badges/scales.jpg",
  },
  {
    id: "m_prov_scholarship",
    tag: { zh: "笃志钱塘", en: "Provincial Honor" },
    title: { zh: "浙江省政府奖学金", en: "Zhejiang Provincial Scholarship" },
    metric: { zh: "省人民政府联合表彰", en: "Conferred by Provincial Government" },
    note: {
      zh: "植根之江大地，扎根工程实践，行囊沉甸，步履不停。",
      en: "Rooted in Zhejiang's fertile soil of engineering and technological innovation.",
    },
    iconImg: "/images/badges/matrix.jpg",
  },
];

const contestActs: ContestAct[] = [
  {
    id: "act_math",
    themeTitle: { zh: "第一幕 算理观天 数模天下", en: "Act I The Calculus of Reason MCM Modeling" },
    themeEpigraph: {
      zh: "三天四夜不灭的灯火，从白纸推演至万行代码。在纷繁世界变量中，以数学之眼洞察万物脉络。",
      en: "Four sleepless nights of mathematical derivation and code, distilling the world's variables into pure truth.",
    },
    badgeTone: "autumn-badge-rose",
    items: [
      {
        id: "c_mcm_ams",
        level: "ams",
        award: { zh: "AMS奖 全球第一名（特等奖提名冠名）", en: "AMS Award 1st Worldwide" },
        name: { zh: "美国大学生数学建模竞赛（MCM / ICM）", en: "Mathematical Contest in Modeling" },
        storySnippet: {
          zh: "与全球万支名校团队竞逐，获美国数学学会 AMS 冠名特等奖，站在世界数学建模最高领奖台。",
          en: "Standing atop global teams to secure the American Mathematical Society distinction.",
        },
      },
      {
        id: "c_cumcm_p1",
        level: "provincial-1",
        award: { zh: "浙江省一等奖", en: "Provincial 1st Prize" },
        name: { zh: "全国大学生数学建模竞赛（国赛）", en: "National Mathematical Modeling Contest (CUMCM)" },
        storySnippet: {
          zh: "国赛攻坚七十二小时，以严密的动态规划与全局优化模型破解工业工程难题。",
          en: "72 hours of intensive modeling solving critical industrial engineering challenges.",
        },
      },
      {
        id: "c_apmcm_cn",
        level: "national-2",
        award: { zh: "全国二等奖", en: "National 2nd Prize" },
        name: { zh: "亚太地区大学生数学建模竞赛（中文赛道）", en: "APMCM Mathematical Modeling (Chinese)" },
        storySnippet: {
          zh: "聚焦复杂生态动力学演进，融合机器学习算法完成鲁棒预测。",
          en: "Ecological dynamics modeling integrated with robust machine learning predictors.",
        },
      },
      {
        id: "c_apmcm_en",
        level: "national-2",
        award: { zh: "全国二等奖", en: "National 2nd Prize" },
        name: { zh: "亚太地区大学生数学建模竞赛（全英文赛道）", en: "APMCM Mathematical Modeling (English)" },
        storySnippet: {
          zh: "全英文技术论文撰写，面向跨国评审团清晰呈现多维算法结构。",
          en: "Complete technical manuscript in English defended before international reviewers.",
        },
      },
    ],
  },
  {
    id: "act_hardware",
    themeTitle: { zh: "第二幕 智车破晓 极客创研", en: "Act II The Silicon Pulse Smart Systems & Robotics" },
    themeEpigraph: {
      zh: "示波器的荧光与电烙铁的微烟，在深夜实验室调试千百次微秒响应，赋予冷冰机械感知与速度。",
      en: "Faint solder smoke and oscilloscope glows, tuning microsecond loops until silicon springs to life.",
    },
    badgeTone: "autumn-badge-gold",
    items: [
      {
        id: "c_smartcar",
        level: "national-2",
        award: { zh: "全国二等奖", en: "National 2nd Prize" },
        name: { zh: "全国大学生智能汽车竞赛", en: "National University Smart Car Competition" },
        storySnippet: {
          zh: "自主设计高速差分运放电路与视觉引导控制，赛道上以极速循迹漂移破风驰骋。",
          en: "Custom differential amplifier PCB and optical tracking navigating high-speed tracks.",
        },
      },
      {
        id: "c_physics",
        anchor: "physics-award",
        level: "national-1",
        award: { zh: "全国一等奖", en: "National First Prize" },
        name: { zh: "大学生物理实验创新竞赛（物创）", en: "University Physics Experiment and Innovation Competition" },
        storySnippet: {
          zh: "研究微观物理机制，设计高灵敏度空间测量装置。",
          en: "Investigated the underlying microscopic physics and designed a high-sensitivity instrument for spatial measurements.",
        },
      },
      {
        id: "c_comp_design",
        level: "provincial-2",
        award: { zh: "浙江省二等奖", en: "Provincial 2nd Prize" },
        name: { zh: "中国大学生计算机设计大赛", en: "China University Computer Design Contest" },
        storySnippet: {
          zh: "融合前沿计算机图形与智能算法，打造高交互度的端云协同软件系统。",
          en: "Cross-platform intelligent interactive system uniting graphics and edge compute.",
        },
      },
      {
        id: "c_robotics",
        level: "provincial-3",
        award: { zh: "三等奖 × 2", en: "3rd Prize (Double)" },
        name: { zh: "浙江省人工智能竞赛 & 智能机器人创意赛", en: "Zhejiang AI & Robotics Creativity Contest" },
        storySnippet: {
          zh: "从多模态神经网络到多轴机械联动，探索智能体在现实物理空间的具身表达。",
          en: "Embodied intelligence from multimodal deep nets to multi-axis mechanical articulation.",
        },
      },
    ],
  },
  {
    id: "act_industry",
    themeTitle: { zh: "第三幕 潮起之江 创变破局", en: "Act III Industrial Frontiers Impact & Innovation" },
    themeEpigraph: {
      zh: "走出象牙塔，让技术穿透实验室窗扉，在产业深水区与社会真实需求里生根发芽。",
      en: "Taking engineering out of textbook pages and planting real algorithms into industrial workflows.",
    },
    badgeTone: "autumn-badge-purple",
    items: [
      {
        id: "c_innov_silver",
        level: "silver",
        award: { zh: "浙江省银奖", en: "Provincial Silver Medal" },
        name: { zh: "中国国际大学生创新大赛（互联网+）", en: "China International College Students Innovation" },
        storySnippet: {
          zh: "高科技成果转化与产学研模式验证，经受行业专家与投资机构严苛路演答辩。",
          en: "Commercializing lab innovations through rigorous investor pitch defense.",
        },
      },
      {
        id: "c_challenge_cup",
        level: "bronze",
        award: { zh: "浙江省铜奖", en: "Provincial Bronze Medal" },
        name: { zh: "“挑战杯”大学生创业计划竞赛（人工智能+专项）", en: "Challenge Cup AI+ Special Track" },
        storySnippet: {
          zh: "探索大模型与实体经济垂直场景融合，赋能智能制造降本增效。",
          en: "Targeting generative AI applications inside high-precision manufacturing pipelines.",
        },
      },
      {
        id: "c_service_outsourcing_nat",
        level: "national-3",
        award: { zh: "全国三等奖 & 东部赛区二等奖", en: "National 3rd & Eastern Regional 2nd" },
        name: { zh: "中国大学生服务外包创新创业大赛", en: "China Service Outsourcing Innovation Contest" },
        storySnippet: {
          zh: "紧扣头部企业真实业务命题，全栈交付高可用数智化解决方案。",
          en: "Delivering production-grade enterprise software directly addressing corporate briefs.",
        },
      },
      {
        id: "c_net_culture",
        level: "national-2",
        award: { zh: "全国二等奖", en: "National 2nd Prize" },
        name: { zh: "全国高校网络文化技术创新大会", en: "National Campus Network Culture Tech Conference" },
        storySnippet: {
          zh: "技术与人文精神共振，运用数字艺术与前端工程构筑温暖的校园文化桥梁。",
          en: "Harmonizing digital artistry and web engineering for campus cultural enrichment.",
        },
      },
    ],
  },
];

const researchLogs: ResearchLog[] = [
  {
    id: "r_thu",
    stage: { zh: "前沿浸润 2024", en: "Immersion 2024" },
    title: { zh: "清华大学 Radar & Signal Lab 科研实习", en: "Internship at THU Radar & Signal Lab" },
    subtitle: { zh: "五道口五月清风 探微雷达信号处理", en: "Five Months at Tsinghua Radar & Signal Lab" },
    narrative: {
      zh: "沉浸于雷达与信号处理顶尖课题组，与导师和博士团队并肩。从微弱信号探测、空间阵列流型到高分辨率谱估计，以矩阵与算法还原波束背后的真实世界。",
      en: "Five months immersed in advanced array signal processing and radar waveform analysis alongside leading faculty and doctoral scholars.",
    },
    stats: { zh: "完成5个月全职科研 深度参与国家级重点课题实验验证", en: "5 Months Full-time   High-resolution Spectrum Estimation" },
  },
  {
    id: "r_national_project",
    stage: { zh: "独立挂帅 2026", en: "Leadership   2026" },
    title: { zh: "国家级大学生创新创业训练计划（项目负责人）", en: "National Innovation Training Program (Leader)" },
    subtitle: { zh: "从白纸选题到独立结题的完整闭环", en: "Principal Investigator National Level" },
    narrative: {
      zh: "以第一负责人身份主持国家级大创项目，带领跨学科团队完成从前沿选题、数学建模、硬件选型到系统实测的全部流程，培育严密的工程闭环能力。",
      en: "Leading a multidisciplinary engineering team through hypothesis, system architecture, prototyping, and rigorous field testing.",
    },
    stats: { zh: "教育部国家级立项批准 带领4人跨专业攻坚组", en: "National Grant Approved 4-member squad" },
  },
  {
    id: "r_papers",
    stage: { zh: "学术立言 论文与审稿", en: "Scholarship Papers & Peer Review" },
    title: { zh: "顶级学术会议论文与国际同行审稿", en: "Publications in Tier-1 Venues & Peer Reviewing" },
    subtitle: { zh: "以第一作者与国际学术共同体直接对话", en: "First-author Manuscripts & Invited Reviewer Role" },
    narrative: {
      zh: "以第一作者录用国际会议学术论文一篇，以第一作者投稿国际顶级会议 CCF-A 类 WWW，以共同第一作者投稿信号处理旗舰会议 CCF-B 类 ICASSP 并受邀担任同行审稿人。在文字与审稿意见的切磋中，淬炼严谨求实的学者底色。",
      en: "One first-author conference paper was accepted. I submitted to WWW (CCF-A) as first author and to ICASSP (CCF-B) as co-first author. I was also invited to serve as a peer reviewer.",
    },
    stats: { zh: "录用 1 篇，WWW 与 ICASSP 各投稿 1 篇，获邀国际审稿", en: "1 accepted · 2 conference submissions · Invited peer reviewer" },
  },
  {
    id: "r_patents",
    stage: { zh: "知产筑基 实体沉淀", en: "Patents Practical Assets" },
    title: { zh: "7 项国家发明专利授权与公开", en: "7 Granted & Published National Invention Patents" },
    subtitle: { zh: "让实验室灵光凝结为可触摸的科技资产", en: "Translating Ingenuity into Protected Engineering Assets" },
    narrative: {
      zh: "拒绝纸上谈兵，将算法创新与系统设计深度结合，累计参与发明专利授权与公开发布 7 项，涵盖信号解算、智能控制与边缘软硬件融合架构。",
      en: "Bridging theoretical algorithms and practical industry IP with 7 granted or published invention patents.",
    },
    stats: { zh: "累计 7 项国家发明专利 涵盖信号解析与软硬件协同系统", en: "7 Invention Patents Filed Signal & Intelligent Control" },
  },
];


export default function MyPersonalPage(){
  const {language:l}=useSiteLanguage(),en=l==="en";
  const [selection,select]=useState({ index: 0, anchor: "" });
  const act=contestActs[selection.index];

  useEffect(() => {
    function followAnchor() {
      const anchor = window.location.hash.slice(1);
      if (!anchor) return;
      const index = contestActs.findIndex(group => group.items.some(item => item.anchor === anchor));
      if (index >= 0) select({ index, anchor });
    }
    followAnchor();
    window.addEventListener("hashchange", followAnchor);
    return () => window.removeEventListener("hashchange", followAnchor);
  }, []);

  useEffect(() => {
    if (!selection.anchor) return;
    const article = document.getElementById(selection.anchor);
    article?.focus({ preventScroll: true });
    article?.scrollIntoView({ block: "center" });
  }, [selection]);
  return <div className="leaf-page dossier">
    <header className="section-opening"><div><p className="rubric">Moonsilver · About</p><h1>{en?"About me":"关于我"}</h1>
      <p>{en?"Notes on automation, contests and signal processing.":"学自动化，做比赛，也写一点雷达和信号处理的笔记。"}</p><Link href="/blog">{en?"Read my journal":"读我的日记"} ↗</Link></div>
      <img src="/folio/echo.webp" alt="" width="720" height="724"/></header>
    <section><h2>{en?"Academic record":"学业记录"}</h2><div className="record-grid">{academicMilestones.map(item=><article key={item.id}>
      <small>{item.tag[l]}</small><h3>{item.title[l]}</h3><strong>{item.metric[l]}</strong><p>{item.note[l]}</p></article>)}</div></section>
    <section><h2>{en?"Competitions":"竞赛经历"}</h2>
    <div className="act-tabs">{contestActs.map((a,i)=><button key={a.id} aria-pressed={i===selection.index} onClick={()=>select({ index: i, anchor: "" })}>{a.themeTitle[l]}</button>)}</div>
    <p>{act.themeEpigraph[l]}</p><div className="record-grid">{act.items.map(item=><article key={item.id} id={item.anchor} tabIndex={item.anchor ? -1 : undefined}><small>{item.award[l]}</small><h3>{item.name[l]}</h3><p>{item.storySnippet[l]}</p></article>)}</div></section>
    <section><h2>{en?"Research journal":"研究手记"}</h2>{researchLogs.map(log=><article className="record" key={log.id}><small>{log.stage[l]}</small><h3>{log.title[l]}</h3><p>{log.subtitle[l]}</p><p>{log.narrative[l]}</p><strong>{log.stats[l]}</strong></article>)}</section>
  </div>;
}
