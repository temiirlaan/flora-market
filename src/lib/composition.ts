import type { Cake, CakeTier, CatalogItem, Composition, ItemKind } from "./types";

export const MAX_TIERS = 4;
export const MAX_DECOR = 6;
export const MAX_EXTRA_EACH = 20;
export const MAX_EXTRAS = 30;
export const MAX_INSCRIPTION = 40;

type Known = Pick<CatalogItem, "id" | "kind"> & { options?: CatalogItem["options"] };
const EXTRA_KINDS: ItemKind[] = ["toy", "balloon"];

export const emptyComposition = (): Composition => ({ flowers: {}, wrapperId: null, ribbonId: null, doubleLayer: false });

export const hasFlowers = (c: Composition) => Object.values(c.flowers).some((n) => n > 0);
export const hasCake = (c: Composition) => !!c.cake?.tiers.length;
export const extrasCount = (c: Composition) => Object.values(c.extras ?? {}).reduce((a, n) => a + (n > 0 ? n : 0), 0);
export const isEmpty = (c: Composition) => !hasFlowers(c) && !hasCake(c) && !extrasCount(c);

/** Все товары состава с видом, который у них должен быть. */
export function usedItems(c: Composition): { id: string; kinds: ItemKind[] }[] {
  const one = (id: string | null | undefined, ...kinds: ItemKind[]) => (id ? [{ id, kinds }] : []);
  return [
    ...Object.keys(c.flowers).flatMap((id) => one(id, "flower")),
    ...one(c.wrapperId, "wrapper"),
    ...one(c.ribbonId, "ribbon"),
    ...(c.cake?.tiers ?? []).flatMap((t) => [...one(t.tierId, "cake_tier"), ...one(t.fillingId, "cake_filling"), ...one(t.coatingId, "cake_coating")]),
    ...(c.cake?.decorIds ?? []).flatMap((id) => one(id, "cake_decor")),
    ...one(c.cake?.boxId, "cake_box"),
    ...Object.keys(c.extras ?? {}).flatMap((id) => one(id, ...EXTRA_KINDS)),
  ];
}

/** Все товары состава есть в магазине и стоят на своих местах (лента — не вместо цветка). */
export function fitsCatalog(c: Composition, items: Known[]) {
  const kinds = new Map(items.map((i) => [i.id, i.kind]));
  return usedItems(c).every((u) => { const k = kinds.get(u.id); return !!k && u.kinds.includes(k); });
}

/** Убирает из состава то, чего больше нет в продаже, — чтобы готовый набор открылся в конструкторе. */
export function pruneComposition(c: Composition, items: Known[]): Composition {
  const has = new Set(items.map((i) => i.id));
  const keep = (id: string | null) => (id && has.has(id) ? id : null);
  const only = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).filter(([id]) => has.has(id)));
  const tiers = (c.cake?.tiers ?? []).filter((t) => has.has(t.tierId)).map((t) => ({ tierId: t.tierId, fillingId: keep(t.fillingId), coatingId: keep(t.coatingId) }));
  return {
    flowers: only(c.flowers), wrapperId: keep(c.wrapperId), ribbonId: keep(c.ribbonId), doubleLayer: c.doubleLayer,
    ...(c.cake && tiers.length ? { cake: { ...c.cake, tiers, decorIds: c.cake.decorIds.filter((id) => has.has(id)), boxId: keep(c.cake.boxId) } } : {}),
    ...(c.extras ? { extras: only(c.extras) } : {}),
  };
}

const tierSize = (items: Known[]) => {
  const sizes = new Map(items.map((i) => [i.id, i.options?.size ?? 0]));
  return (t: CakeTier) => sizes.get(t.tierId) ?? 0;
};

/** Ярусы в том порядке, в котором торт может стоять: большие внизу. */
export function sortTiers(tiers: CakeTier[], items: Known[]) {
  const size = tierSize(items);
  return [...tiers].sort((a, b) => size(b) - size(a));
}

/** Нижний ярус не меньше верхнего. */
export function cakeStands(cake: Cake, items: Known[]) {
  const size = tierSize(items);
  return cake.tiers.every((t, i) => i === 0 || size(t) <= size(cake.tiers[i - 1]));
}
