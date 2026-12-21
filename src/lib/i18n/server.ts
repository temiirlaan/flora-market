import "server-only";
import { cookies } from "next/headers";
import { DICTS, isLang, isTheme, LANG_COOKIE, THEME_COOKIE, type Lang, type Theme } from "./dict";

/** Язык из cookie, по умолчанию русский. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : "ru";
}
/** Тема из cookie: светлая, тёмная или как в системе (по умолчанию). */
export async function getTheme(): Promise<Theme> {
  const v = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(v) ? v : "auto";
}

export async function getDict() {
  return DICTS[await getLang()];
}
