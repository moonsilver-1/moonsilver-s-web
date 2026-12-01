"use client";

import { useSiteLanguage } from "./language-provider";
import s from "./scene-return.module.css";

const labels = {
  river: { zh: "回到江岸", en: "Back to the riverbank" },
  harbor: { zh: "回到港口", en: "Back to the harbor" },
  echo: { zh: "回到山上", en: "Back to the hilltop" },
};

export function SceneReturn({ scene }: { scene: keyof typeof labels }) {
  const { language } = useSiteLanguage();
  return <a href={`/#${scene}`} className={s.link}>
    <span aria-hidden="true">↶</span>{labels[scene][language]}
  </a>;
}
