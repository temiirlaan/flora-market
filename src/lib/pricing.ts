import { hasFlowers } from "./composition";
import type { Composition } from "./types";

export type PriceItem = { id: string; price: number };

/** Цена собранного букета или торта с аксессуарами. Единый расчёт для клиента и сервера. */
export function compositionPrice(c: Composition, items: PriceItem[], doubleLayerPrice: number) {
  const byId = new Map(items.map((i) => [i.id, i.price]));
  let sum = 0;
  for (const [id, n] of Object.entries(c.flowers)) {
    const p = byId.get(id);
    if (p === undefined || !Number.isInteger(n) || n < 0) continue;
    sum += p * n;
  }
  // обёртка и лента бывают только у букета: без цветов их нет ни на картинке, ни в составе заказа
  if (hasFlowers(c)) {
    if (c.wrapperId && byId.has(c.wrapperId)) sum += byId.get(c.wrapperId)!;
    if (c.ribbonId && byId.has(c.ribbonId)) sum += byId.get(c.ribbonId)!;
    if (c.doubleLayer && c.wrapperId) sum += doubleLayerPrice;
  }
  if (c.cake?.tiers.length) {
    const ids = [...c.cake.tiers.flatMap((t) => [t.tierId, t.fillingId, t.coatingId]), ...c.cake.decorIds, c.cake.boxId];
    for (const id of ids) sum += (id && byId.get(id)) || 0;
  }
  for (const [id, n] of Object.entries(c.extras ?? {})) {
    const p = byId.get(id);
    if (p === undefined || !Number.isInteger(n) || n < 0) continue;
    sum += p * n;
  }
  return sum;
}

export function flowerCount(c: Composition) {
  return Object.values(c.flowers).reduce((a, n) => a + (n > 0 ? n : 0), 0);
}

export function sameComposition(a: Composition, b: Composition) {
  const counts = (r: Record<string, number>) => Object.entries(r).filter(([, n]) => n > 0).sort(([x], [y]) => x.localeCompare(y));
  const cake = (k: Composition["cake"]) => k?.tiers.length
    ? [k.tiers.map((t) => [t.tierId, t.fillingId ?? null, t.coatingId ?? null]), [...k.decorIds].sort(), k.boxId ?? null, k.inscription.trim()]
    : null;
  const norm = (c: Composition) =>
    JSON.stringify([counts(c.flowers), c.wrapperId ?? null, c.ribbonId ?? null, !!c.doubleLayer, cake(c.cake), counts(c.extras ?? {})]);
  return norm(a) === norm(b);
}

export const MAX_STEMS_PER_FLOWER = 101;
export const MAX_STEMS_TOTAL = 151;
