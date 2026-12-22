"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { items, shops, users } from "@/db/schema";
import { standardItems } from "@/lib/defaults";
import { createSession, destroySession, hashPassword, loginReset, loginThrottle, verifyPassword } from "@/lib/auth";
import { slugify } from "@/lib/format";

export type FormState = { error?: string; ok?: string } | undefined;

const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : null);
const home = (role: string) => (role === "admin" ? "/admin" : role === "shop" ? "/panel" : "/");

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Введите почту и пароль" };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  const key = `${ip}:${email}`;
  if (!loginThrottle(key)) return { error: "Слишком много попыток. Подождите 10 минут" };
  const u = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!u || !(await verifyPassword(password, u.passwordHash))) return { error: "Неверная почта или пароль" };
  if (u.isBlocked) return { error: "Аккаунт заблокирован. Напишите в поддержку" };
  loginReset(key);
  await createSession(u.id);
  redirect(safeNext(fd.get("next")) ?? home(u.role));
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Укажите имя"),
  email: z.string().trim().toLowerCase().email("Проверьте почту"),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{10,18}$/, "Проверьте телефон"),
  password: z.string().min(8, "Пароль — минимум 8 символов"),
});

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, phone, password } = parsed.data;
  const exists = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (exists) return { error: "Аккаунт с этой почтой уже есть. Войдите" };
  const [u] = await db.insert(users).values({ name, email, phone, passwordHash: await hashPassword(password), role: "customer" }).returning();
  await createSession(u.id);
  redirect(safeNext(fd.get("next")) ?? "/");
}

const partnerSchema = registerSchema.extend({
  shopName: z.string().trim().min(2, "Укажите название магазина"),
  address: z.string().trim().min(5, "Укажите адрес магазина"),
  category: z.enum(["flowers", "cakes"]).default("flowers"),
});

export async function partnerAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = partnerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const exists = await db.query.users.findFirst({ where: eq(users.email, d.email) });
  if (exists) return { error: "Аккаунт с этой почтой уже есть" };
  let slug = slugify(d.shopName);
  if (await db.query.shops.findFirst({ where: eq(shops.slug, slug) })) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  const userId = await db.transaction(async (tx) => {
    const [u] = await tx.insert(users).values({ name: d.name, email: d.email, phone: d.phone, passwordHash: await hashPassword(d.password), role: "shop" }).returning();
    const [s] = await tx.insert(shops).values({ name: d.shopName, slug, address: d.address, phone: d.phone, ownerId: u.id, status: "pending", category: d.category }).returning();
    const std = standardItems(s.id, d.category);
    if (std.length) await tx.insert(items).values(std);
    return u.id;
  });
  await createSession(userId);
  redirect("/panel");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
