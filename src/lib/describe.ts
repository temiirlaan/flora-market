import { hasFlowers } from "./composition";
import type { CatalogItem, Composition } from "./types";

/** Строки состава для магазина и покупателя. */
export function describe(c: Composition, items: Pick<CatalogItem, "id" | "name" | "kind">[]) {
  const by = new Map(items.map((i) => [i.id, i]));
  const name = (id: string | null | undefined) => (id ? by.get(id)?.name : undefined);
  const lines: string[] = [];
  for (const [id, n] of Object.entries(c.flowers)) {
    const it = by.get(id);
    if (it && n > 0) lines.push(`${it.name} × ${n}`);
  }
  if (hasFlowers(c)) {
    if (name(c.wrapperId)) lines.push(`Обёртка: ${name(c.wrapperId)}${c.doubleLayer ? ", двойной слой" : ""}`);
    else lines.push("Без обёртки");
    if (name(c.ribbonId)) lines.push(`Лента: ${name(c.ribbonId)}`);
  }
  if (c.cake?.tiers.length) {
    const many = c.cake.tiers.length > 1;
    c.cake.tiers.forEach((t, i) => {
      const parts = [name(t.tierId), name(t.fillingId) && `начинка: ${name(t.fillingId)}`, name(t.coatingId) && `покрытие: ${name(t.coatingId)}`].filter(Boolean);
      lines.push(`${many ? `Ярус ${i + 1}${i === 0 ? " (нижний)" : ""}` : "Торт"}: ${parts.join(", ")}`);
    });
    const decor = c.cake.decorIds.map(name).filter(Boolean);
    if (decor.length) lines.push(`Украшения: ${decor.join(", ")}`);
    if (c.cake.inscription.trim()) lines.push(`Надпись: «${c.cake.inscription.trim()}»`);
    lines.push(name(c.cake.boxId) ? `Упаковка торта: ${name(c.cake.boxId)}` : "Без упаковки для торта");
  }
  for (const [id, n] of Object.entries(c.extras ?? {})) {
    const it = by.get(id);
    if (it && n > 0) lines.push(`${it.name} × ${n}`);
  }
  return lines;
}
