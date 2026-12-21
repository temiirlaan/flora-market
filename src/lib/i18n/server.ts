import "server-only";
import { cookies } from "next/headers";
import { DICTS, isLang, LANG_COOKIE, type Lang } from "./dict";

/** Язык из cookie, по умолчанию русский. */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(v) ? v : "ru";
}
export async function getDict() {
  return DICTS[await getLang()];
}
