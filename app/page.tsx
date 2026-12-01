import type { Metadata } from "next";
import Cinema from "./cinema/cinema";

export const metadata: Metadata = {
  title: "钱塘江畔",
  description: "沿着钱塘江走走。读 Moonsilver 的骑行日记，驾驶夜港救援艇，翻开山上的雷达笔记。",
};

export default function Home() {
  return <Cinema />;
}
