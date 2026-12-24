"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bouquets, itemKindEnum, items, orders, planPayments, postcards, shops } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { cakeStands, fitsCatalog, isEmpty, usedItems } from "@/lib/composition";
import { cakeSchema, extrasSchema } from "@/lib/composition-schema";
import { cleanOptions } from "@/lib/item-options";
import { PLAN_KEYS, PLANS } from "@/lib/plans";
import type { Composition } from "@/lib/types";
import { fetchUpdates, findConnect, sendTelegram, telegramConfig } from "@/lib/telegram";

export type ActionResult = { error?: string; ok?: string } | undefined;

/** Доступ к магазину: владелец или админ. */
export async function assertShopAccess(shopId: string) {
  const u = await getUser();
  if (!u) throw new Error("Нужен вход");
  const s = await db.query.shops.findFirst({ where: eq(shops.id, shopId) });
  if (!s) throw new Error("Магазин не найден");
  if (u.role !== "admin" && s.ownerId !== u.id) throw new Error("Нет доступа");
  return { user: u, shop: s };
}

const money = z.coerce.number().int("Цена — целое число").min(0, "Цена не может быть отрицательной").max(10_000_000);
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Цвет в формате #RRGGBB");

function done(msg = "Сохранено"): ActionResult {
  revalidatePath("/panel", "layout");
  return { ok: msg };
}
function fail(e: unknown): ActionResult {
  if (e instanceof z.ZodError) return { error: e.issues[0].message };
  return { error: e instanceof Error ? e.message : "Не получилось сохранить" };
}

/* ---------- Товары: цветы, упаковка, части торта, аксессуары ---------- */

const itemSchema = z.object({
  name: z.string().trim().min(2, "Название — минимум 2 символа").max(60),
  price: money,
  color,
  isActive: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export async function saveItem(_: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const shopId = String(fd.get("shopId"));
    await assertShopAccess(shopId);
    const data = itemSchema.parse({ name: fd.get("name"), price: fd.get("price"), color: fd.get("color"), isActive: fd.get("isActive") });
    const id = String(fd.get("id") ?? "");
    const optionsOf = (kind: typeof items.$inferSelect.kind) =>
      cleanOptions(kind, { shape: fd.get("opt:shape"), finish: fd.get("opt:finish"), size: fd.get("opt:size"), text: fd.get("opt:text") });
    if (id) {
      const cur = await db.query.items.findFirst({ where: and(eq(items.id, id), eq(items.shopId, shopId)) });
      if (!cur) return { error: "Позиция не найдена" };
      const r = await db.update(items).set({ ...data, options: optionsOf(cur.kind) }).where(and(eq(items.id, id), eq(items.shopId, shopId))).returning({ id: items.id });
      if (!r.length) return { error: "Позиция не найдена" };
      return done();
    }
    const kind = z.enum(itemKindEnum.enumValues).parse(fd.get("kind"));
    await db.insert(items).values({ ...data, options: optionsOf(kind), shopId, kind, sort: 100 });
    return done("Добавлено");
  } catch (e) { return fail(e); }
}

export async function deleteItem(shopId: string, id: string): Promise<ActionResult> {
  try {
    await assertShopAccess(shopId);
    const it = await db.query.items.findFirst({ where: and(eq(items.id, id), eq(items.shopId, shopId)) });
    if (!it) return { error: "Позиция не найдена" };
    if (it.isStandard) return { error: "Стандартную позицию можно только скрыть" };
    const used = (await db.select({ c: bouquets.composition }).from(bouquets).where(eq(bouquets.shopId, shopId)))
      .some(({ c }) => usedItems(c).some((u) => u.id === id));
    if (used) return { error: "Позиция есть в готовом букете или торте. Уберите её оттуда или просто скройте" };
    await db.delete(items).where(eq(items.id, id));
    return done("Удалено");
  } catch (e) { return fail(e); }
}

/* ---------- Готовые букеты и торты ---------- */

const bouquetSchema = z.object({
  name: z.string().trim().min(2, "Название — минимум 2 символа").max(60),
  description: z.string().trim().max(240),
  price: money.refine((n) => n > 0, "Укажите цену"),
  isActive: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export async function saveBouquet(_: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const shopId = String(fd.get("shopId"));
    const { shop } = await assertShopAccess(shopId);
    const base = bouquetSchema.parse({ name: fd.get("name"), description: fd.get("description") ?? "", price: fd.get("price"), isActive: fd.get("isActive") });
    const shopItems = await db.select().from(items).where(eq(items.shopId, shopId));
    const ids = new Map(shopItems.map((i) => [i.id, i.kind]));
    const flowers: Record<string, number> = {};
    for (const [k, v] of fd.entries()) {
      if (!k.startsWith("f:")) continue;
      const id = k.slice(2);
      const n = Math.floor(Number(v));
      if (ids.get(id) === "flower" && n > 0) flowers[id] = Math.min(101, n);
    }
    const wrapperId = String(fd.get("wrapperId") || "") || null;
    const ribbonId = String(fd.get("ribbonId") || "") || null;
    const json = (k: string): unknown => { try { return JSON.parse(String(fd.get(k) || "null")); } catch { return null; } };
    const cake = cakeSchema.nullable().parse(json("cake"));
    const extras = Object.fromEntries(Object.entries(extrasSchema.nullable().parse(json("extras")) ?? {}).filter(([, n]) => n > 0));
    const composition: Composition = {
      flowers, wrapperId, ribbonId, doubleLayer: !!wrapperId && fd.get("doubleLayer") === "on",
      ...(cake?.tiers.length ? { cake } : {}),
      ...(Object.keys(extras).length ? { extras } : {}),
    };
    if (isEmpty(composition)) return { error: "Добавьте в состав хотя бы один цветок или ярус торта" };
    if (!fitsCatalog(composition, shopItems)) return { error: "Одной из позиций состава больше нет в каталоге. Обновите страницу" };
    if (composition.cake && !cakeStands(composition.cake, shopItems)) return { error: "Верхний ярус больше нижнего. Поменяйте их местами" };
    const id = String(fd.get("id") ?? "");
    const { maxBouquets, title } = PLANS[shop.plan];
    if (base.isActive && maxBouquets !== null) {
      const others = and(eq(bouquets.shopId, shopId), eq(bouquets.isActive, true), id ? ne(bouquets.id, id) : undefined);
      const [{ n }] = await db.select({ n: count() }).from(bouquets).where(others);
      // уже опубликованную позицию можно править и сверх лимита: на витрине всё равно видны только первые
      const cur = id ? await db.query.bouquets.findFirst({ where: and(eq(bouquets.id, id), eq(bouquets.shopId, shopId)), columns: { isActive: true } }) : undefined;
      if (n >= maxBouquets && !cur?.isActive) return { error: `В тарифе «${title}» на витрине может быть до ${maxBouquets} готовых наборов. Скройте лишний или смените тариф` };
    }
    if (id) {
      const r = await db.update(bouquets).set({ ...base, composition }).where(and(eq(bouquets.id, id), eq(bouquets.shopId, shopId))).returning({ id: bouquets.id });
      if (!r.length) return { error: "Не нашли эту позицию. Обновите страницу" };
      return done();
    }
    await db.insert(bouquets).values({ ...base, composition, shopId, sort: 100 });
    return done("Добавлено на витрину");
  } catch (e) { return fail(e); }
}

export async function deleteBouquet(shopId: string, id: string): Promise<ActionResult> {
  try {
    await assertShopAccess(shopId);
    await db.delete(bouquets).where(and(eq(bouquets.id, id), eq(bouquets.shopId, shopId)));
    return done("Удалено");
  } catch (e) { return fail(e); }
}

/* ---------- Открытки ---------- */

const postcardSchema = z.object({
  name: z.string().trim().min(2, "Название — минимум 2 символа").max(60),
  price: money,
  isActive: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
});

export async function savePostcard(_: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const shopId = String(fd.get("shopId"));
    const { shop } = await assertShopAccess(shopId);
    if (!PLANS[shop.plan].postcards) return { error: "Открытки доступны в тарифах «Про» и «Макс»" };
    const data = postcardSchema.parse({ name: fd.get("name"), price: fd.get("price") || 0, isActive: fd.get("isActive") });
    const id = String(fd.get("id") ?? "");
    if (id) {
      const r = await db.update(postcards).set(data).where(and(eq(postcards.id, id), eq(postcards.shopId, shopId))).returning({ id: postcards.id });
      if (!r.length) return { error: "Открытка не найдена" };
      return done();
    }
    await db.insert(postcards).values({ ...data, shopId });
    return done("Открытка добавлена");
  } catch (e) { return fail(e); }
}

export async function deletePostcard(shopId: string, id: string): Promise<ActionResult> {
  try {
    await assertShopAccess(shopId);
    await db.delete(postcards).where(and(eq(postcards.id, id), eq(postcards.shopId, shopId)));
    return done("Удалено");
  } catch (e) { return fail(e); }
}

/* ---------- Профиль магазина ---------- */

const profileSchema = z.object({
  name: z.string().trim().min(2, "Укажите название").max(60),
  description: z.string().trim().max(400),
  address: z.string().trim().min(5, "Укажите адрес").max(160),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{10,18}$/, "Проверьте телефон"),
  accent: color,
  doubleLayerPrice: money,
});

export async function saveProfile(_: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const shopId = String(fd.get("shopId"));
    await assertShopAccess(shopId);
    const data = profileSchema.parse(Object.fromEntries(fd));
    await db.update(shops).set(data).where(eq(shops.id, shopId));
    revalidatePath("/", "layout");
    return { ok: "Сохранено" };
  } catch (e) { return fail(e); }
}

/* ---------- Реквизиты для выплат ---------- */

const optional = <T extends z.ZodTypeAny>(schema: T) => z.union([z.literal(""), schema]);
const payoutSchema = z.object({
  payoutKaspiPhone: optional(z.string().regex(/^\+77\d{9}$/, "Номер Kaspi в формате +7 7XX XXX XX XX")),
  payoutIban: optional(z.string().regex(/^KZ[0-9A-Z]{18}$/, "IBAN: KZ и ещё 18 символов, всего 20")),
  payoutBank: z.string().max(80),
  payoutTaxId: optional(z.string().regex(/^\d{12}$/, "ИИН или БИН — 12 цифр")),
  payoutRecipient: z.string().max(120),
});

/** «8 707 123-45-67», «+7(707)1234567» → «+77071234567». */
const normalizePhone = (v: string) => {
  const d = v.replace(/[^\d+]/g, "");
  return d.startsWith("8") && d.length === 11 ? `+7${d.slice(1)}` : d.startsWith("7") && d.length === 11 ? `+${d}` : d;
};

export async function savePayout(_: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const shopId = String(fd.get("shopId"));
    await assertShopAccess(shopId);
    const raw = (k: string) => String(fd.get(k) ?? "").trim();
    const data = payoutSchema.parse({
      payoutKaspiPhone: normalizePhone(raw("payoutKaspiPhone")),
      payoutIban: raw("payoutIban").replace(/\s/g, "").toUpperCase(),
      payoutBank: raw("payoutBank"),
      payoutTaxId: raw("payoutTaxId").replace(/\s/g, ""),
      payoutRecipient: raw("payoutRecipient"),
    });
    if (!data.payoutKaspiPhone && !data.payoutIban) throw new Error("Укажите номер Kaspi или IBAN, чтобы мы могли переводить деньги");
    await db.update(shops).set(data).where(eq(shops.id, shopId));
    revalidatePath("/panel", "layout");
    revalidatePath("/admin", "layout");
    return { ok: "Реквизиты сохранены" };
  } catch (e) { return fail(e); }
}

/* ---------- Тариф ---------- */

/** Магазин сообщает, что перевёл оплату. Сумму берём с сервера, срок продлевает админ. */
export async function requestPlanPayment(_: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const shopId = String(fd.get("shopId"));
    const { shop } = await assertShopAccess(shopId);
    if (shop.status === "pending") return { error: "Тариф можно оплатить после одобрения магазина" };
    const plan = z.enum(PLAN_KEYS, "Выберите тариф").parse(fd.get("plan"));
    const r = await db.insert(planPayments).values({ shopId, plan, amount: PLANS[plan].price }).onConflictDoNothing().returning({ id: planPayments.id });
    if (!r.length) return { error: "Предыдущая оплата ещё на проверке" };
    revalidatePath("/admin", "layout");
    return done("Отправлено на проверку");
  } catch (e) { return fail(e); }
}

/* ---------- Заказы ---------- */

const NEXT: Record<string, string[]> = {
  new: ["accepted", "rejected"],
  accepted: ["in_progress", "rejected"],
  in_progress: ["delivering"],
  delivering: ["completed"],
};

export async function setOrderStatus(shopId: string, orderId: string, status: string, note?: string): Promise<ActionResult> {
  try {
    const { user } = await assertShopAccess(shopId);
    const o = await db.query.orders.findFirst({ where: and(eq(orders.id, orderId), eq(orders.shopId, shopId)) });
    if (!o) return { error: "Заказ не найден" };
    const allowed = user.role === "admin" ? [...(NEXT[o.status] ?? []), "cancelled"] : NEXT[o.status] ?? [];
    if (!allowed.includes(status)) return { error: "Этот шаг сейчас недоступен — обновите страницу" };
    if (status === "rejected" && !note?.trim()) return { error: "Напишите покупателю причину отказа" };
    await db.update(orders).set({
      status: status as typeof o.status, updatedAt: new Date(),
      ...(note?.trim() ? { shopNote: note.trim().slice(0, 300) } : {}),
    }).where(eq(orders.id, orderId));
    revalidatePath("/panel", "layout");
    revalidatePath("/admin", "layout");
    return { ok: "Статус обновлён" };
  } catch (e) { return fail(e); }
}

/* ---------- Уведомления о заказах ---------- */

/** Без вебхука (локальный запуск): ищем «/start <код>» в последних сообщениях боту. */
export async function checkTelegram(shopId: string): Promise<ActionResult> {
  try {
    const { shop } = await assertShopAccess(shopId);
    if (shop.notifyTelegramChatId) return done("Telegram подключён");
    const cfg = telegramConfig();
    if (!cfg) return { error: "Бот не настроен. Обратитесь к администратору" };
    const updates = await fetchUpdates();
    const chatId = updates ? findConnect(updates, shopId, cfg.token) : null;
    if (!chatId) return { error: "Пока не видим вашего сообщения боту. Откройте ссылку, нажмите «Старт» в Telegram и попробуйте ещё раз" };
    await db.update(shops).set({ notifyTelegramChatId: chatId }).where(eq(shops.id, shopId));
    await sendTelegram(chatId, `Готово! Новые заказы магазина «${shop.name}» будут приходить сюда.`);
    return done("Telegram подключён");
  } catch (e) { return fail(e); }
}

export async function disconnectTelegram(shopId: string): Promise<ActionResult> {
  try {
    await assertShopAccess(shopId);
    await db.update(shops).set({ notifyTelegramChatId: "" }).where(eq(shops.id, shopId));
    return done("Telegram отключён");
  } catch (e) { return fail(e); }
}

export async function testTelegram(shopId: string): Promise<ActionResult> {
  try {
    const { shop } = await assertShopAccess(shopId);
    if (!shop.notifyTelegramChatId) return { error: "Сначала подключите Telegram" };
    const ok = await sendTelegram(shop.notifyTelegramChatId, `Проверка: уведомления магазина «${shop.name}» работают 🌸`);
    return ok ? { ok: "Отправили тестовое сообщение" } : { error: "Не получилось отправить. Возможно, бот заблокирован — подключите заново" };
  } catch (e) { return fail(e); }
}

export async function saveWhatsapp(_: ActionResult, fd: FormData): Promise<ActionResult> {
  try {
    const shopId = String(fd.get("shopId"));
    await assertShopAccess(shopId);
    const phone = normalizePhone(String(fd.get("notifyWhatsappPhone") ?? "").trim());
    if (phone && !/^\+7\d{10}$/.test(phone)) return { error: "Номер WhatsApp в формате +7 7XX XXX XX XX" };
    await db.update(shops).set({ notifyWhatsappPhone: phone }).where(eq(shops.id, shopId));
    return done("Номер сохранён");
  } catch (e) { return fail(e); }
}
