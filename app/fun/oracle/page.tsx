import type { Metadata } from "next";
import { OracleClient } from "@/app/fun/oracle/oracle-client";

export const metadata: Metadata = {
  title: "猜大学",
  description: "想好一所中国大陆普通高校，根据所在地、办学层次和校名线索，看看能否猜中。",
};

export default function OraclePage() {
  return <OracleClient />;
}
