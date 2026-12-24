"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { photos, planPayments, sessions, shops, users } from "@/db/schema";
import { ADMIN_SHOP_COOKIE, getUser, hashPassword } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { addDays, nextPaidUntil, planDate, TRIAL_DAYS } from "@/lib/plans";
import { hasPaidPlan } from "@/lib/queries";
import { standardItems } from "@/lib/defaults";
import { items } from "@/db/schema";

type R = { error?: string; ok?: string } | undefined;

async function admin() {
  const u = await getUser();
  if (!u || u.role !== "admin") throw new Error("Только для администратора");
  return u;
}
const fail = (e: unknown): R => ({ error: e instanceof z.ZodError ? e.issues[0].message : e instanceof Error ? e.message : "Ошибка" });

const roleSchema = z.enum(["admin", "shop", "customer"]);

export async function createUser(_: R, fd: FormData): Promise<R> {
  try {
    await admin();
    const d = z.object({
      name: z.string().trim().min(2, "Укажите имя"),
      email: z.string().trim().toLowerCase().email("Проверьте почту"),
      phone: z.string().trim().max(20),
      password: z.string().min(8, "Пароль — минимум 8 символов"),
      role: roleSchema,
    }).parse(Object.fromEntries(fd));
    if (await db.query.users.findFirst({ where: eq(users.email, d.email) })) return { error: "Такая почта уже есть" };
    await db.insert(users).values({ name: d.name, email: d.email, phone: d.phone || null, role: d.role, passwordHash: await hashPassword(d.password) });
    revalidatePath("/admin/users");
    return { ok: `Пользователь ${d.email} создан` };
  } catch (e) { return fail(e); }
}

export async function updateUser(id: string, patch: { role?: string; isBlocked?: boolean }): Promise<R> {
  try {
    const me = await admin();
    if (id === me.id) return { error: "Свою роль и доступ менять нельзя" };
    const set: { role?: "admin" | "shop" | "customer"; isBlocked?: boolean } = {};
    if (patch.role) set.role = roleSchema.parse(patch.role);
    if (typeof patch.isBlocked === "boolean") set.isBlocked = patch.isBlocked;
    await db.update(users).set(set).where(eq(users.id, id));
    if (set.isBlocked || set.role) await db.delete(sessions).where(eq(sessions.userId, id)); // выкинуть из всех сессий
    revalidatePath("/admin/users");
    return { ok: "Сохранено" };
  } catch (e) { return fail(e); }
}

export async function resetPassword(id: string, password: string): Promise<R> {
  try {
    await admin();
    if (password.length < 8) return { error: "Пароль — минимум 8 символов" };
    await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, id));
    await db.delete(sessions).where(eq(sessions.userId, id));
    return { ok: "Пароль изменён" };
  } catch (e) { return fail(e); }
}

export async function setShopStatus(id: string, status: "pending" | "active" | "hidden"): Promise<R> {
  try {
    await admin();
    await db.update(shops).set({ status }).where(eq(shops.id, id));
    // первый месяц бесплатный и начинается с первой публикации
    if (status === "active") await db.update(shops).set({ paidUntil: addDays(new Date(), TRIAL_DAYS) }).where(and(eq(shops.id, id), isNull(shops.paidUntil)));
    revalidatePath("/", "layout");
    return { ok: "Статус изменён" };
  } catch (e) { return fail(e); }
}

export async function createShop(_: R, fd: FormData): Promise<R> {
  try {
    await admin();
    const d = z.object({
      name: z.string().trim().min(2, "Укажите название"),
      ownerEmail: z.string().trim().toLowerCase().email("Проверьте почту владельца"),
      address: z.string().trim().min(5, "Укажите адрес"),
      category: z.enum(["flowers", "cakes"]).default("flowers"),
    }).parse(Object.fromEntries(fd));
    const owner = await db.query.users.findFirst({ where: eq(users.email, d.ownerEmail) });
    if (!owner) return { error: "Сначала создайте пользователя-владельца с этой почтой" };
    if (await db.query.shops.findFirst({ where: eq(shops.ownerId, owner.id) })) return { error: "У этого пользователя уже есть магазин" };
    let slug = slugify(d.name);
    if (await db.query.shops.findFirst({ where: eq(shops.slug, slug) })) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    await db.transaction(async (tx) => {
      const [s] = await tx.insert(shops).values({ name: d.name, slug, address: d.address, ownerId: owner.id, category: d.category, status: "active", paidUntil: addDays(new Date(), TRIAL_DAYS), phone: owner.phone ?? "" }).returning();
      const std = standardItems(s.id, d.category);
      if (std.length) await tx.insert(items).values(std);
      if (owner.role === "customer") await tx.update(users).set({ role: "shop" }).where(eq(users.id, owner.id));
    });
    revalidatePath("/admin/shops");
    return { ok: `Магазин «${d.name}» создан` };
  } catch (e) { return fail(e); }
}

export async function openShopCabinet(id: string) {
  await admin();
  (await cookies()).set(ADMIN_SHOP_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
  redirect("/panel");
}

export async function moderatePhoto(id: string, decision: "approved" | "rejected"): Promise<R> {
  try {
    await admin();
    await db.update(photos).set({ moderation: decision }).where(and(eq(photos.id, id), ne(photos.status, "processing")));
    revalidatePath("/", "layout");
    return { ok: decision === "approved" ? "Опубликовано" : "Отклонено" };
  } catch (e) { return fail(e); }
}

export async function decidePlanPayment(id: string, decision: "confirmed" | "rejected"): Promise<R> {
  try {
    const u = await admin();
    const until = await db.transaction(async (tx) => {
      // меняем только заявку на проверке: повторное нажатие не продлит тариф второй раз
      const [p] = await tx.update(planPayments).set({ status: decision, decidedBy: u.id, decidedAt: new Date() })
        .where(and(eq(planPayments.id, id), eq(planPayments.status, "pending"))).returning();
      if (!p) throw new Error("Эта оплата уже обработана. Обновите страницу");
      if (decision === "rejected") return null;
      const [s] = await tx.select().from(shops).where(eq(shops.id, p.shopId)).for("update");
      // hasPaidPlan читает базу вне транзакции, поэтому не считает оплату, которую подтверждаем сейчас
      const paidUntil = nextPaidUntil(s, p.plan, !(await hasPaidPlan(s.id)));
      await tx.update(shops).set({ plan: p.plan, paidUntil }).where(eq(shops.id, s.id));
      await tx.update(planPayments).set({ paidUntil }).where(eq(planPayments.id, id));
      return paidUntil;
    });
    revalidatePath("/", "layout");
    return { ok: until ? `Тариф действует до ${planDate(until)}` : "Отклонено" };
  } catch (e) { return fail(e); }
}
