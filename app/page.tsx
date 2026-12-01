import type { Metadata } from "next";
import Folio from "./folio/folio";

export const metadata: Metadata = {
  title: "Moonsilver · 选页",
  description: "Moonsilver 的日记、棋盘与雷达笔记。",
};

export default function Home() {
  return <Folio />;
}
