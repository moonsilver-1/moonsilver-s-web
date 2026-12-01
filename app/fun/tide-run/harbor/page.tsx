import type { Metadata } from "next";
import HarborPort from "./harbor-port";

export const metadata: Metadata = {
  title: "夜港搜救 · Harbor Rescue",
  description: "在钱塘江夜港自由驾驶救援艇，用声呐找人，绕过礁区，靠港送人上岸。",
};

export default function HarborPage() {
  return <HarborPort />;
}
