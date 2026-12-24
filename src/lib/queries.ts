import "server-only";
import { and, asc, avg, count, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { bouquets, items, photos, planPayments, postcards, reviews, shops, type Photo } from "@/db/schema";
import { fitsCatalog } from "./composition";
import { fileUrl } from "./storage";
import { addDays, GRACE_DAYS, PLAN_KEYS, PLANS } from "./plans";
import type { PhotoView, CatalogItem } from "./types";
export type { PhotoView, CatalogItem };

/** Публичная картинка: только готовая и одобренная. owner=true — показать и неодобренную. */
export function photoView(p: Pick<Photo, "processedPath" | "status" | "moderation" | "width" | "height"> | null | undefined, owner = false): PhotoView {
  if (!p || p.status !== "ready" || !p.processedPath) return null;
  if (!owner && p.moderation !== "approved") return null;
  return { url: fileUrl(p.processedPath)!, w: p.width ?? 1, h: p.height ?? 1 };
}

export async function photosByIds(ids: (string | null)[]) {
  const list = ids.filter((x): x is string => !!x);
  if (!list.length) return new Map<string, Photo>();
  const rows = await db.select().from(photos).where(inArray(photos.id, list));
  return new Map(rows.map((r) => [r.id, r]));
}

export async function shopRatings(shopIds: string[]) {
  if (!shopIds.length) return new Map<string, { rating: number; reviews: number }>();
  const rows = await db
    .select({ shopId: reviews.shopId, rating: avg(reviews.rating), n: count() })
    .from(reviews).where(inArray(reviews.shopId, shopIds)).groupBy(reviews.shopId);
  return new Map(rows.map((r) => [r.shopId, { rating: Number(r.rating ?? 0), reviews: Number(r.n) }]));
}

/** Условие «магазин виден покупателям»: то же правило, что isShopOpen в plans.ts. */
export const shopOpen = () => and(eq(shops.status, "active"), or(isNull(shops.paidUntil), gt(shops.paidUntil, addDays(new Date(), -GRACE_DAYS))));

/** Платил ли магазин за тариф хоть раз (нет — идёт бесплатный месяц). */
export async function hasPaidPlan(shopId: string) {
  return !!(await db.query.planPayments.findFirst({ where: and(eq(planPayments.shopId, shopId), eq(planPayments.status, "confirmed")) }));
}

/** Магазины каталога. Только публичные поля: карточка уходит в браузер целиком. */
export async function listShops(category?: string) {
  const where = category
    ? and(shopOpen(), eq(shops.category, category as "flowers"))
    : shopOpen();
  const rows = await db.select().from(shops).where(where).orderBy(asc(shops.name));
  const [ratings, logos, counts] = await Promise.all([
    shopRatings(rows.map((r) => r.id)),
    photosByIds(rows.map((r) => r.logoPhotoId)),
    rows.length
      ? db.select({ shopId: bouquets.shopId, n: count() }).from(bouquets)
          .where(and(inArray(bouquets.shopId, rows.map((r) => r.id)), eq(bouquets.isActive, true)))
          .groupBy(bouquets.shopId)
      : Promise.resolve([]),
  ]);
  const cnt = new Map(counts.map((c) => [c.shopId, Number(c.n)]));
  return rows
    .map((s) => ({
      id: s.id, slug: s.slug, category: s.category, name: s.name, accent: s.accent, description: s.description, address: s.address,
      rank: PLANS[s.plan].rank, promoted: PLANS[s.plan].promoted,
      logo: photoView(s.logoPhotoId ? logos.get(s.logoPhotoId) : null),
      rating: ratings.get(s.id)?.rating ?? 0,
      reviews: ratings.get(s.id)?.reviews ?? 0,
      bouquets: Math.min(cnt.get(s.id) ?? 0, PLANS[s.plan].maxBouquets ?? Infinity),
    }))
    .sort((a, b) => b.rank - a.rank || b.rating - a.rating || b.reviews - a.reviews);
}

const POSTCARD_PLANS = PLAN_KEYS.filter((k) => PLANS[k].postcards);

/** Открытки магазинов, если они входят в тариф. owner=true — все, с неодобренными фото (для кабинета). */
export async function shopPostcards(shopIds: string[], owner = false) {
  if (!shopIds.length) return [];
  const rows = await db.select().from(postcards)
    .where(owner ? inArray(postcards.shopId, shopIds) : and(
      inArray(postcards.shopId, db.select({ id: shops.id }).from(shops).where(and(inArray(shops.id, shopIds), inArray(shops.plan, POSTCARD_PLANS)))),
      eq(postcards.isActive, true),
    ))
    .orderBy(asc(postcards.price), asc(postcards.name));
  const ph = await photosByIds(rows.map((r) => r.photoId));
  return rows.map((r) => ({ ...r, photoRow: r.photoId ? ph.get(r.photoId) ?? null : null, photo: photoView(r.photoId ? ph.get(r.photoId) : null, owner) }));
}

/** Всё, что нужно витрине и конструктору магазина. Покупатель видит не больше готовых наборов, чем входит в тариф. */
export async function shopCatalog(shopId: string, owner = false) {
  const [itemRows, allBouquets, shop] = await Promise.all([
    db.select().from(items).where(owner ? eq(items.shopId, shopId) : and(eq(items.shopId, shopId), eq(items.isActive, true)))
      .orderBy(asc(items.kind), asc(items.sort), asc(items.name)),
    db.select().from(bouquets).where(owner ? eq(bouquets.shopId, shopId) : and(eq(bouquets.shopId, shopId), eq(bouquets.isActive, true)))
      .orderBy(asc(bouquets.sort), asc(bouquets.name)),
    db.query.shops.findFirst({ where: eq(shops.id, shopId), columns: { plan: true } }),
  ]);
  const max = shop && !owner ? PLANS[shop.plan].maxBouquets : null;
  // набор, в котором что-то снято с продажи, заказать нельзя — покупателю его не показываем
  const sellable = owner ? allBouquets : allBouquets.filter((b) => fitsCatalog(b.composition, itemRows));
  const bqRows = max === null ? sellable : sellable.slice(0, max);
  const ph = await photosByIds([...itemRows.map((i) => i.photoId), ...bqRows.map((b) => b.photoId)]);
  const catalog: (CatalogItem & { isActive: boolean; sort: number; photoId: string | null })[] = itemRows.map((i) => ({
    id: i.id, kind: i.kind, name: i.name, price: i.price, color: i.color, options: i.options, isStandard: i.isStandard,
    isActive: i.isActive, sort: i.sort, photoId: i.photoId,
    photo: photoView(i.photoId ? ph.get(i.photoId) : null, owner),
  }));
  const ready = bqRows.map((b) => ({
    ...b,
    photo: photoView(b.photoId ? ph.get(b.photoId) : null, owner),
  }));
  return { items: catalog, bouquets: ready, photos: ph };
}

export async function shopReviews(shopId: string, limit = 20) {
  return db.select().from(reviews).where(eq(reviews.shopId, shopId)).orderBy(desc(reviews.createdAt)).limit(limit);
}

export async function getShopBySlug(slug: string) {
  const s = await db.query.shops.findFirst({ where: eq(shops.slug, slug) });
  if (!s) return null;
  const [r, logo] = await Promise.all([shopRatings([s.id]), photosByIds([s.logoPhotoId])]);
  return {
    ...s,
    logo: photoView(s.logoPhotoId ? logo.get(s.logoPhotoId) : null),
    rating: r.get(s.id)?.rating ?? 0,
    reviews: r.get(s.id)?.reviews ?? 0,
  };
}

export const nowSql = sql`now()`;
