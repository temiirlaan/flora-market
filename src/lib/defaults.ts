import "server-only";

/** Стандартные позиции платформы для нового магазина. Кондитерской плёнка для букетов не нужна. */
export function standardItems(shopId: string, category: "flowers" | "cakes" = "flowers") {
  if (category === "cakes") return [];
  return [{ shopId, kind: "wrapper" as const, name: "Прозрачная плёнка", price: 400, color: "#dbeaf3", isStandard: true, sort: 99 }];
}
