"use client";

import { useSyncExternalStore } from "react";
import type { CartLine } from "./types";

const KEY = "flora-cart-v1";
let cache: CartLine[] | null = null;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as CartLine[]) : [];
    if (!Array.isArray(cache)) cache = [];
  } catch {
    cache = [];
  }
  return cache;
}
function write(next: CartLine[]) {
  cache = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* приватный режим: корзина живёт до перезагрузки */ }
  listeners.forEach((l) => l());
}

const EMPTY: CartLine[] = [];
export function useCart() {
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

export const cart = {
  add(line: Omit<CartLine, "key" | "qty">) {
    const list = read();
    // одинаковый готовый букет без изменений — увеличиваем количество
    const same = line.bouquetId && !line.preview?.startsWith("data:")
      ? list.find((l) => l.bouquetId === line.bouquetId && l.shopId === line.shopId && JSON.stringify(l.composition) === JSON.stringify(line.composition))
      : undefined;
    if (same) return write(list.map((l) => (l === same ? { ...l, qty: Math.min(20, l.qty + 1) } : l)));
    write([...list, { ...line, key: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, qty: 1 }]);
  },
  setQty(key: string, qty: number) {
    write(read().map((l) => (l.key === key ? { ...l, qty: Math.max(1, Math.min(20, qty)) } : l)));
  },
  remove(key: string) {
    write(read().filter((l) => l.key !== key));
  },
  removeShop(shopId: string) {
    write(read().filter((l) => l.shopId !== shopId));
  },
  clear() { write([]); },
};
