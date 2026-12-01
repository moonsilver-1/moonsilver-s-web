export type School = {
  id: string;
  name: string;
  province: string;
  city: string;
  level: string;
  ownership?: string;
  aliases?: string[];
};

export const regions: Record<string, readonly string[]> = {
  华北: ["北京", "天津", "河北", "山西", "内蒙古"],
  东北: ["辽宁", "吉林", "黑龙江"],
  华东: ["上海", "江苏", "浙江", "安徽", "福建", "江西", "山东"],
  华中: ["河南", "湖北", "湖南"],
  华南: ["广东", "广西", "海南"],
  西南: ["重庆", "四川", "贵州", "云南", "西藏"],
  西北: ["陕西", "甘肃", "青海", "宁夏", "新疆"],
};
const regionOf = new Map(Object.entries(regions).flatMap(([region, provinces]) =>
  provinces.map(province => [province, region] as const)));

type Field = "region" | "province" | "city" | "level" | "ownership" | "suffix" | "length";
export type Clue =
  | { kind: Field }
  | { kind: "word"; token: string }
  | { kind: "letter"; index: number; prefix: string };
export type Question = { key: string; clue: Clue; choices: string[] };
export type Step =
  | { kind: "answer"; question: Question; answer: string | null }
  | { kind: "reject"; school: School }
  | { kind: "release" };

const nameWords = ["师范", "职业", "技术", "理工", "财经", "工业", "医学", "医科", "农业", "科技", "交通",
  "工程", "艺术", "科学", "城市", "信息", "民族", "中医", "管理", "航空", "建筑", "商", "教育", "体育", "警",
  "铁路", "卫生", "电子", "旅游", "海洋", "石油", "水利", "外语", "音乐", "传媒", "电力", "应用"];
const endings = ["高等专科学校", "职业技术大学", "职业大学", "职业技术学院", "职业学院", "大学", "学院", "学校"];
const yesNo = ["yes", "no"];
const collator = new Intl.Collator("zh-CN");
const spellings = new WeakMap<School, string[]>();

function characters(school: School) {
  let chars = spellings.get(school);
  if (!chars) {
    chars = Array.from(school.name).filter(char => /\p{Script=Han}/u.test(char));
    spellings.set(school, chars);
  }
  return chars;
}

export function answerFor(school: School, clue: Clue): string {
  switch (clue.kind) {
    case "region": return regionOf.get(school.province) ?? "";
    case "province": return school.province;
    case "city": return school.city;
    case "level": return school.level;
    case "ownership": return school.ownership ?? "";
    case "suffix": return endings.find(ending => school.name.endsWith(ending)) ?? "其他结尾";
    case "length": return String(characters(school).length);
    case "word": return school.name.includes(clue.token) ? "yes" : "no";
    case "letter": return characters(school)[clue.index] ?? "∅";
  }
}

export function remaining(schools: readonly School[], steps: readonly Step[]): School[] {
  let active: Extract<Step, {kind: "answer"}>[] = [];
  const excluded = new Set<string>();
  for (const step of steps) {
    if (step.kind === "release") active = [];
    if (step.kind === "reject") excluded.add(step.school.id);
    if (step.kind === "answer" && step.answer !== null) active.push(step);
  }
  return schools.filter(school => !excluded.has(school.id) &&
    active.every(step => answerFor(school, step.question.clue) === step.answer));
}

function questionKey(clue: Clue) {
  if (clue.kind === "word") return "word/" + clue.token;
  if (clue.kind === "letter") return "letter/" + clue.index;
  return clue.kind;
}

/** Every offered answer is backed by at least one remaining school. A field
 * with missing observations is never used to eliminate an unknown school. */
export function nextQuestion(schools: readonly School[], steps: readonly Step[]): Question | null {
  if (schools.length < 2) return null;
  const asked = new Set<string>();
  let unknownStreak = 0;
  for (const step of steps) {
    if (step.kind === "release") { asked.clear(); unknownStreak = 0; }
    if (step.kind === "answer") {
      asked.add(step.question.key);
      unknownStreak = step.answer === null ? unknownStreak + 1 : 0;
    }
  }
  if (unknownStreak >= 5) return null;
  let best: Question | null = null;
  let bestScore = -1;

  function consider(clue: Clue, ease: number, maxOptions = 10) {
    const key = questionKey(clue);
    if (asked.has(key)) return;
    const groups = new Map<string, number>();
    for (const school of schools) {
      const value = answerFor(school, clue);
      if (!value) return;
      groups.set(value, (groups.get(value) ?? 0) + 1);
      if (groups.size > maxOptions) return;
    }
    if (groups.size < 2) return;
    let sameGroup = 0;
    for (const count of groups.values()) sameGroup += (count / schools.length) ** 2;
    // Expected fraction removed after one truthful answer, weighted toward
    // easy facts. The complete candidate set participates in every split.
    const score = (1 - sameGroup) * ease;
    if (score <= bestScore) return;
    bestScore = score;
    const choices = clue.kind === "word" ? yesNo : [...groups.keys()].sort(
      clue.kind === "length" ? (a,b) => Number(a)-Number(b) : collator.compare);
    best = { key, clue, choices };
  }

  consider({kind: "region"}, 1.25);
  consider({kind: "province"}, asked.has("region") ? 1.20 : 1.12, asked.has("region") ? 31 : 11);
  const sameProvince = schools.every(school => school.province === schools[0].province);
  if (sameProvince) consider({kind: "city"}, 1.18, 32);
  consider({kind: "level"}, 1.03);
  consider({kind: "ownership"}, .82);
  consider({kind: "suffix"}, .81);
  for (const token of nameWords) consider({kind: "word", token}, .76);

  // Geography works well at national scale. In a smaller set, one shared
  // prefix or a name length can resolve what many yes/no questions cannot.
  if (schools.length > 150 && bestScore >= .36) return best;
  const first = characters(schools[0]);
  let shared = 0;
  while (shared < first.length && schools.every(school => characters(school)[shared] === first[shared])) shared++;
  consider({kind: "letter", index:shared, prefix:first.slice(0,shared).join("")}, 1.04, 32);
  consider({kind: "length"}, .93, 12);
  if (schools.length > 12 && bestScore >= .38) return best;

  const longest = Math.max(...schools.map(school => characters(school).length));
  for (let index = 0; index < longest; index++) {
    consider({kind: "letter", index, prefix:""}, .87 / (1 + .08 * index), 40);
  }
  return best;
}
