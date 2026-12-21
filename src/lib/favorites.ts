"use client";

import { useSyncExternalStore } from "react";

/** Избранные магазины: список slug в localStorage, как корзина. */
const KEY = "flora-favorites-v1";
let cache: string[] | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    cache = [];
  }
  return cache;
}
function write(next: string[]) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* приватный режим */ }
  listeners.forEach((l) => l());
}

const EMPTY: string[] = [];
export function useFavorites() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; cb(); } };
      window.addEventListener("storage", onStorage);
      return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
    },
    read,
    () => EMPTY,
  );
}

export const favorites = {
  toggle(slug: string) {
    const list = read();
    write(list.includes(slug) ? list.filter((s) => s !== slug) : [slug, ...list].slice(0, 200));
  },
};
