import "server-only";

/** Стандартные позиции платформы, которые есть у каждого нового магазина. */
export function standardItems(shopId: string) {
  return [{ shopId, kind: "wrapper" as const, name: "Прозрачная плёнка", price: 400, color: "#dbeaf3", isStandard: true, sort: 99 }];
}
