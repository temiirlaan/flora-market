import type { Composition } from "./types";

export type PriceItem = { id: string; price: number };

/** Цена собранного букета. Единый расчёт для клиента и сервера. */
export function compositionPrice(c: Composition, items: PriceItem[], doubleLayerPrice: number) {
  const byId = new Map(items.map((i) => [i.id, i.price]));
  let sum = 0;
  for (const [id, n] of Object.entries(c.flowers)) {
    const p = byId.get(id);
    if (p === undefined || !Number.isInteger(n) || n < 0) continue;
    sum += p * n;
  }
  if (c.wrapperId && byId.has(c.wrapperId)) sum += byId.get(c.wrapperId)!;
  if (c.ribbonId && byId.has(c.ribbonId)) sum += byId.get(c.ribbonId)!;
  if (c.doubleLayer && c.wrapperId) sum += doubleLayerPrice;
  return sum;
}

export function flowerCount(c: Composition) {
  return Object.values(c.flowers).reduce((a, n) => a + (n > 0 ? n : 0), 0);
}

export function sameComposition(a: Composition, b: Composition) {
  const norm = (c: Composition) =>
    JSON.stringify([
      Object.entries(c.flowers).filter(([, n]) => n > 0).sort(([x], [y]) => x.localeCompare(y)),
      c.wrapperId ?? null, c.ribbonId ?? null, !!c.doubleLayer,
    ]);
  return norm(a) === norm(b);
}

export const MAX_STEMS_PER_FLOWER = 101;
export const MAX_STEMS_TOTAL = 151;
