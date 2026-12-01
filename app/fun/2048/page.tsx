"use client";

import dynamic from "next/dynamic";

// A fresh board depends on browser storage and random piece placement.
const Game = dynamic(() => import("./game-client"), { ssr: false });

export default function Page() {
  return <Game />;
}
