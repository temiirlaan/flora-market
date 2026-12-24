"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";
import { db } from "@/db";
import { bouquets, items, orderItems, orders, photos, postcards, reviews, shops } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { cakeStands, extrasCount, fitsCatalog, isEmpty, MAX_EXTRAS } from "@/lib/composition";
import { compositionSchema } from "@/lib/composition-schema";
import { describe } from "@/lib/describe";
import { compositionPrice, flowerCount, MAX_STEMS_TOTAL, sameComposition } from "@/lib/pricing";
import { PLANS } from "@/lib/plans";
import { saveFile } from "@/lib/storage";
import { PAYMENT_METHODS } from "@/lib/format";
import { shopOpen, shopPostcards } from "@/lib/queries";
import { linkButton, orderMessage, sendTelegram } from "@/lib/telegram";

const orderSchema = z.object({
  recipientName: z.string().trim().min(2, "Укажите имя получателя").max(80),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{10,18}$/, "Проверьте телефон получателя"),
  address: z.string().trim().min(5, "Укажите адрес доставки").max(300),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Выберите дату"),
  deliveryTime: z.string().min(3).max(40),
  comment: z.string().max(500),
  paymentMethod: z.enum(["cash", "card", "apple_pay", "google_pay"]).default("cash"),
  lines: z.array(z.object({
    shopId: z.string().uuid(),
    bouquetId: z.string().uuid().nullable(),
    composition: compositionSchema,
    qty: z.number().int().min(1).max(20),
    preview: z.string().nullable(),
    title: z.string().max(120),
    clientPrice: z.number(),
  })).min(1, "Корзина пуста").max(30),
  postcards: z.array(z.object({
    shopId: z.string().uuid(),
    postcardId: z.string().uuid(),
    text: z.string().trim().max(300, "Текст открытки — не больше 300 символов"),
  })).max(30).default([]),
});

/** Активные открытки магазинов из корзины — для выбора при оформлении. */
export async function checkoutPostcards(shopIds: unknown) {
  const ids = z.array(z.string().uuid()).max(30).safeParse(shopIds);
  if (!ids.success) return [];
  const rows = await shopPostcards(ids.data);
  return rows.map((r) => ({ id: r.id, shopId: r.shopId, name: r.name, price: r.price, photo: r.photo?.url ?? null }));
}

async function savePreview(preview: string | null): Promise<string | null> {
  if (!preview?.startsWith("data:image/")) return null;
  const b64 = preview.split(",")[1] ?? "";
  if (b64.length > 1_400_000) return null;
  try {
    const out = await sharp(Buffer.from(b64, "base64")).resize(600, 720, { fit: "inside" }).webp({ quality: 84 }).toBuffer();
    return await saveFile("orders", "webp", out);
  } catch {
    return null;
  }
}

function panelUrl() {
  const base = process.env.APP_URL?.trim().replace(/\/$/, "");
  return base ? `${base}/panel` : undefined;
}

export async function placeOrder(input: unknown): Promise<{ error?: string; count?: number }> {
  const user = await getUser();
  if (!user) return { error: "Войдите, чтобы оформить заказ" };
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!PAYMENT_METHODS[d.paymentMethod].available) return { error: "Этот способ оплаты пока недоступен. Выберите оплату наличными" };
  const date = new Date(d.deliveryDate + "T23:59:59+05:00");
  if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) return { error: "Дата доставки уже прошла" };

  const shopIds = [...new Set(d.lines.map((l) => l.shopId))];
  const shopRows = await db.select().from(shops).where(and(inArray(shops.id, shopIds), shopOpen()));
  if (shopRows.length !== shopIds.length) return { error: "Один из магазинов сейчас не принимает заказы. Удалите его товары из корзины" };
  const itemRows = await db.select().from(items).where(and(inArray(items.shopId, shopIds), eq(items.isActive, true)));
  const bqIds = d.lines.map((l) => l.bouquetId).filter((x): x is string => !!x);
  const bqRows = bqIds.length ? await db.select().from(bouquets).where(inArray(bouquets.id, bqIds)) : [];
  const bqPhotoIds = bqRows.map((b) => b.photoId).filter((x): x is string => !!x);
  const bqPhotos = bqPhotoIds.length ? await db.select().from(photos).where(inArray(photos.id, bqPhotoIds)) : [];

  // Пересчитываем всё на сервере: цене из браузера не доверяем.
  const prepared: { shopId: string; title: string; config: z.infer<typeof compositionSchema> & { bouquetId: string | null }; lines: string[]; price: number; qty: number; previewPath: string | null }[] = [];
  let changedPrice = false;
  for (const l of d.lines) {
    const shopItems = itemRows.filter((i) => i.shopId === l.shopId);
    const c = l.composition;
    if (!fitsCatalog(c, shopItems)) return { error: `В заказе «${l.title}» есть позиция, которой больше нет в магазине. Удалите его из корзины и соберите заново` };
    if (isEmpty(c)) return { error: `В заказе «${l.title}» ничего не выбрано` };
    if (flowerCount(c) > MAX_STEMS_TOTAL) return { error: `Проверьте количество цветов в букете «${l.title}»` };
    if (extrasCount(c) > MAX_EXTRAS) return { error: `Игрушек и шаров в одном заказе — не больше ${MAX_EXTRAS}` };
    if (c.cake && !cakeStands(c.cake, shopItems)) return { error: `В торте «${l.title}» верхний ярус больше нижнего. Поменяйте их местами` };
    const shop = shopRows.find((s) => s.id === l.shopId)!;
    const bq = l.bouquetId ? bqRows.find((b) => b.id === l.bouquetId && b.shopId === l.shopId && b.isActive) : undefined;
    const isTemplate = !!bq && sameComposition(c, bq.composition);
    const price = isTemplate ? bq!.price : compositionPrice(c, shopItems, shop.doubleLayerPrice);
    if (price !== l.clientPrice) changedPrice = true;
    let previewPath: string | null = null;
    if (isTemplate && bq!.photoId) previewPath = bqPhotos.find((p) => p.id === bq!.photoId && p.status === "ready")?.processedPath ?? null;
    if (!previewPath) previewPath = await savePreview(l.preview);
    prepared.push({
      shopId: l.shopId,
      title: isTemplate ? bq!.name : l.title.slice(0, 120) || "Свой набор",
      config: { ...c, bouquetId: bq?.id ?? null },
      lines: describe(c, shopItems),
      price, qty: l.qty, previewPath,
    });
  }
  // Открытки: проверяем, что открытка принадлежит магазину и сейчас доступна; цену берём из базы.
  const pcIds = d.postcards.map((p) => p.postcardId);
  const pcRows = pcIds.length ? await db.select().from(postcards).where(and(inArray(postcards.id, pcIds), eq(postcards.isActive, true))) : [];
  const pcByShop = new Map<string, { id: string; name: string; price: number; text: string }>();
  for (const p of d.postcards) {
    if (!shopIds.includes(p.shopId) || pcByShop.has(p.shopId)) continue;
    const row = PLANS[shopRows.find((s) => s.id === p.shopId)!.plan].postcards ? pcRows.find((r) => r.id === p.postcardId && r.shopId === p.shopId) : undefined;
    if (!row) return { error: "Выбранной открытки больше нет в магазине. Выберите другую" };
    pcByShop.set(p.shopId, { id: row.id, name: row.name, price: row.price, text: p.text });
  }

  if (changedPrice) return { error: "Магазин обновил цены. Откройте корзину, удалите изменившиеся товары и добавьте их снова" };

  const created: { chatId: string; text: string }[] = [];
  await db.transaction(async (tx) => {
    for (const shopId of shopIds) {
      const mine = prepared.filter((p) => p.shopId === shopId);
      const pc = pcByShop.get(shopId);
      const total = mine.reduce((a, p) => a + p.price * p.qty, 0) + (pc?.price ?? 0);
      const [o] = await tx.insert(orders).values({
        customerId: user.id, shopId, total, recipientName: d.recipientName, phone: d.phone, address: d.address,
        deliveryDate: d.deliveryDate, deliveryTime: d.deliveryTime, comment: d.comment.trim(), paymentMethod: d.paymentMethod,
        ...(pc ? { postcardId: pc.id, postcardName: pc.name, postcardPrice: pc.price, postcardText: pc.text } : {}),
      }).returning();
      await tx.insert(orderItems).values(mine.map((p) => ({ orderId: o.id, title: p.title, config: p.config, lines: p.lines, price: p.price, qty: p.qty, previewPath: p.previewPath })));
      const chatId = shopRows.find((s) => s.id === shopId)!.notifyTelegramChatId;
      if (chatId) created.push({ chatId, text: orderMessage({ ...o, items: mine, postcardName: pc?.name, postcardText: pc?.text }) });
    }
  });
  // Уведомления магазинам — после записи заказа; сбой Telegram не мешает оформлению.
  const button = linkButton("Открыть в кабинете", panelUrl());
  await Promise.all(created.map((c) => sendTelegram(c.chatId, c.text, button)));
  revalidatePath("/account");
  return { count: shopIds.length };
}

export async function cancelOrder(orderId: string) {
  const user = await getUser();
  if (!user) return;
  const o = await db.query.orders.findFirst({ where: eq(orders.id, orderId) });
  if (!o || o.customerId !== user.id || o.status !== "new") return;
  await db.update(orders).set({ status: "cancelled", updatedAt: new Date() }).where(eq(orders.id, orderId));
  revalidatePath("/account");
}

export async function leaveReview(orderId: string, _: unknown, fd: FormData): Promise<{ error?: string; ok?: boolean }> {
  const user = await getUser();
  if (!user) return { error: "Войдите" };
  const o = await db.query.orders.findFirst({ where: eq(orders.id, orderId) });
  if (!o || o.customerId !== user.id) return { error: "Заказ не найден" };
  if (o.status !== "completed") return { error: "Отзыв можно оставить после получения заказа" };
  const rating = Number(fd.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Поставьте оценку от 1 до 5" };
  const text = String(fd.get("text") ?? "").trim().slice(0, 1000);
  const exists = await db.query.reviews.findFirst({ where: eq(reviews.orderId, orderId) });
  if (exists) return { error: "Вы уже оставили отзыв на этот заказ" };
  await db.insert(reviews).values({ orderId, shopId: o.shopId, customerId: user.id, authorName: user.name.split(" ")[0], rating, text });
  revalidatePath("/account");
  return { ok: true };
}
