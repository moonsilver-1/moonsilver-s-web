import type { Metadata } from "next";
import TideRun from "./tide-run";

export const metadata: Metadata = {
  title: "钱塘江夜航 · Tide Run",
  description: "在钱塘江上驾艇逃潮，越过木排、压舱穿梁，在三条水道间拾取河灯。也可以在航标计时赛中挑战最佳航迹。",
};

export default function TideRunPage() {
  return <TideRun />;
}
