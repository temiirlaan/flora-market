import type { CatalogItem, Composition } from "./types";

/** Строки состава для магазина и покупателя. */
export function describe(c: Composition, items: Pick<CatalogItem, "id" | "name" | "kind">[]) {
  const by = new Map(items.map((i) => [i.id, i]));
  const lines: string[] = [];
  for (const [id, n] of Object.entries(c.flowers)) {
    const it = by.get(id);
    if (it && n > 0) lines.push(`${it.name} × ${n}`);
  }
  if (c.wrapperId && by.get(c.wrapperId)) lines.push(`Обёртка: ${by.get(c.wrapperId)!.name}${c.doubleLayer ? ", двойной слой" : ""}`);
  else lines.push("Без обёртки");
  if (c.ribbonId && by.get(c.ribbonId)) lines.push(`Лента: ${by.get(c.ribbonId)!.name}`);
  return lines;
}
