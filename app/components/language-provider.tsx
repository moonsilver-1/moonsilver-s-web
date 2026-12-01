"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  DEFAULT_LANGUAGE,
  type SiteLanguage,
  htmlLang,
  normalizeSiteLanguage,
} from "@/app/lib/site-language";

type LanguageContextValue = {
  language: SiteLanguage;
  setLanguage: (language: SiteLanguage) => void;
  toggleLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readLanguage() {
  return normalizeSiteLanguage(window.localStorage.getItem("site-lang"));
}

function subscribeLanguage(update: () => void) {
  window.addEventListener("site-language-change", update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener("site-language-change", update);
    window.removeEventListener("storage", update);
  };
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(subscribeLanguage, readLanguage, () => DEFAULT_LANGUAGE);

  useEffect(() => {
    document.documentElement.lang = htmlLang(language);
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => {
    function setLanguage(nextLanguage: SiteLanguage) {
      window.localStorage.setItem("site-lang", nextLanguage);
      window.dispatchEvent(new Event("site-language-change"));
    }

    function toggleLanguage() {
      setLanguage(language === "en" ? "zh" : "en");
    }
    return {
      language,
      setLanguage,
      toggleLanguage,
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useSiteLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useSiteLanguage must be used within LanguageProvider");
  }

  return context;
}
