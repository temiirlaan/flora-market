"use client";

import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import { DICTS, LANG_COOKIE, LANG_LABEL, LANGS, THEME_COOKIE, type Lang, type Theme } from "./dict";
import { useEffect, useState } from "react";

const Ctx = createContext<Lang>("ru");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
export const useDict = () => DICTS[useContext(Ctx)];

/** Переключатель Рус / Қаз / Eng: язык хранится в cookie на год. */
export function LangSwitch() {
  const lang = useLang();
  const router = useRouter();
  return (
    <div role="group" aria-label={DICTS[lang].menu.language} className="flex gap-1 rounded-full bg-mist p-1">
      {LANGS.map((l) => (
        <button key={l} type="button" lang={l} aria-pressed={l === lang}
          onClick={() => { document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`; router.refresh(); }}
          className={`h-8 flex-1 rounded-full px-3 text-sm font-bold ${l === lang ? "bg-paper text-berry shadow-sm" : "text-muted hover:text-ink"}`}>
          {LANG_LABEL[l]}
        </button>
      ))}
    </div>
  );
}

/** Переключатель темы: светлая / тёмная / как в системе. Меняет data-theme сразу, без перезагрузки. */
export function ThemeSwitch() {
  const t = useDict().menu;
  const [theme, setTheme] = useState<Theme>("auto");
  useEffect(() => {
    const v = document.documentElement.dataset.theme;
    setTheme(v === "light" || v === "dark" ? v : "auto");
  }, []);
  function pick(v: Theme) {
    setTheme(v);
    document.cookie = `${THEME_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax`;
    if (v === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = v;
  }
  const opts: { v: Theme; label: string; icon: React.ReactNode }[] = [
    { v: "light", label: t.light, icon: <path d="M12 4V2m0 20v-2m8-8h2M2 12h2m13.7-5.7 1.4-1.4M4.9 19.1l1.4-1.4m0-11.4L4.9 4.9m14.2 14.2-1.4-1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" /> },
    { v: "dark", label: t.dark, icon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /> },
    { v: "auto", label: t.auto, icon: <path d="M4 5h16v11H4zM9 20h6m-3-4v4" /> },
  ];
  return (
    <div role="group" aria-label={t.theme} className="flex gap-1 rounded-full bg-mist p-1">
      {opts.map((o) => (
        <button key={o.v} type="button" aria-pressed={o.v === theme} title={o.label} aria-label={o.label} onClick={() => pick(o.v)}
          className={`grid h-8 flex-1 place-items-center rounded-full ${o.v === theme ? "bg-paper text-berry shadow-sm" : "text-muted hover:text-ink"}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{o.icon}</svg>
        </button>
      ))}
    </div>
  );
}
