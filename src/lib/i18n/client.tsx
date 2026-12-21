"use client";

import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import { DICTS, LANG_COOKIE, LANG_LABEL, LANGS, type Lang } from "./dict";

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
