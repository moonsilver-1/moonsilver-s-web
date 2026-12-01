export const goMoves = [[2, 5], [6, 3], [3, 2], [4, 2], [2, 2], [6, 4]] as const;

export const leaves = [
  {
    image: "/folio/river.webp", href: "/blog/钱塘江骑车",
    zh: { type: "日记", date: "二〇二六年四月三十日", lines: ["钱塘江", "骑车"], subtitle: "By the Qiantang River", text: "“之前没骑过公路车，搞得我腰酸背痛，结果好像还没到09的热身速度。”", action: "读这篇日记", short: "钱塘江骑车", alt: "一位红衣骑车人沿钱塘江岸前行，远处是铁桥和群山。"},
    en: { type: "Journal", date: "30 April 2026", lines: ["By the", "Qiantang River"], subtitle: "钱塘江骑车", text: "“I’d never ridden a road bike before. My back was aching, and I don’t think I’d even reached 09’s warm-up pace.”", action: "Read the diary", short: "The river ride", alt: "A cyclist in red follows the riverbank below the railway bridge."},
    caption: "Qiantang River", legend: "钱塘江畔",
  },
  {
    image: "/folio/stones.webp", href: "/fun/weiqi",
    zh: { type: "游戏", date: "围棋", lines: ["落一颗", "黑子"], subtitle: "Black plays first", text: "黑先，白后。两个人可以共用一面棋盘，也可以开一间房，把另一色留给远处的朋友。", action: "坐下对弈", short: "一盘围棋", alt: "一只手捏着黑子，悬在散落着棋子的木棋盘上。"},
    en: { type: "Play", date: "Go", lines: ["Black", "plays first"], subtitle: "落一颗黑子", text: "Share a board across the table, or open a room and leave the white stones for a friend somewhere else.", action: "Take a seat", short: "A game of Go", alt: "A hand holds a black Go stone above a wooden board."},
    caption: "Black & white", legend: "黑白之间",
  },
  {
    image: "/folio/echo.webp", href: "/study/mimo-radar",
    zh: { type: "学习笔记", date: "MIMO 雷达", lines: ["回声", "从哪来"], subtitle: "Where echoes come from", text: "同一道回波落在不同的天线上，会差那么一点时间。从这一点差别，能不能算出来波的方向？", action: "翻开雷达笔记", short: "回声从哪来", alt: "深蓝夜空下，一面抛物面天线仰向弧形星轨。"},
    en: { type: "Notebook", date: "MIMO radar", lines: ["Where echoes", "come from"], subtitle: "回声从哪来", text: "An echo reaches one antenna a moment before the next. How much can that tiny delay tell us about the direction it came from?", action: "Read the notebook", short: "Listening for echoes", alt: "A parabolic antenna beneath star trails in a deep blue sky."},
    caption: "Listening station", legend: "听见回波",
  },
] as const;
