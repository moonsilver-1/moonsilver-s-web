"use client";

import { useRouter } from "next/navigation";
import HarborMission from "./harbor-mission";
import { SceneReturn } from "@/app/components/scene-return";

export default function HarborPort() {
  const router = useRouter();
  return <HarborMission short={false} onExit={() => router.push("/fun/tide-run")}
    sceneReturn={<SceneReturn scene="harbor" />} />;
}
