export const chapters = [
  {
    id: "river", image: "/cinema/river.webp", href: "/blog/钱塘江骑车",
    zh: { title: "钱塘江骑车", note: "四月三十日的日记", body: "之前没骑过公路车，搞得我腰酸背痛，结果好像还没到09的热身速度。", action: "读骑行日记", next: "去港口", alt: "傍晚的钱塘江边，一辆红色公路车靠在栏杆上，远处的桥映着夕阳。" },
    en: { title: "A ride by the Qiantang", note: "Journal, 30 April", body: "I’d never ridden a road bike before. My back was aching, and I don’t think I’d even reached 09’s warm-up pace.", action: "Read the cycling diary", next: "Down to the harbor", alt: "A red road bike rests against a railing by the Qiantang River. The last light catches the bridge." },
  },
  {
    id: "harbor", image: "/cinema/harbor.webp", href: "/fun/tide-run/harbor",
    zh: { title: "夜港搜救", note: "", body: "开船出港，听声呐找人。救援艇只有两个空位，什么时候返航，由你来定。", action: "驾驶救援艇", next: "去山上", alt: "橙色救援艇停在灯塔边，船舱里的灯亮着。" },
    en: { title: "Harbor rescue", note: "", body: "Cast off and use sonar to find the people in the water. You have two seats. You decide when to turn back.", action: "Pilot the rescue boat", next: "Up to the hilltop", alt: "An orange rescue boat sits beside a lighthouse, its cabin lit from within." },
  },
  {
    id: "echo", image: "/cinema/echo.webp", href: "/study/mimo-radar",
    zh: { title: "回声从哪来？", note: "", body: "同一道回波，到达两根天线的时间差了一点点。凭这点时差，能找到它来的方向吗？", action: "翻开雷达笔记", next: "", alt: "山脊上的抛物面天线仰向暮色中的天空。" },
    en: { title: "Where echoes come from", note: "", body: "One antenna picks up an echo a moment before the next. Can that tiny delay tell us which way it came from?", action: "Open the radar notebook", next: "", alt: "On the ridge, a radio dish tilts toward the evening sky." },
  },
] as const;

export const stills = chapters.map(chapter => chapter.image);
