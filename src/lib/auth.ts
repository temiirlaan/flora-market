import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, shops, type Role, type User } from "@/db/schema";

const COOKIE = "fm_session";
const TTL_DAYS = 30;

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 11);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TTL_DAYS * 864e5);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  jar.delete(COOKIE);
}

export type SessionUser = Pick<User, "id" | "email" | "name" | "phone" | "role">;

export async function getUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ id: users.id, email: users.email, name: users.name, phone: users.phone, role: users.role, isBlocked: users.isBlocked })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const u = rows[0];
  if (!u || u.isBlocked) return null;
  return { id: u.id, email: u.email, name: u.name, phone: u.phone, role: u.role };
}

/** Требует вход и одну из ролей; админ проходит везде. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const u = await getUser();
  if (!u) {
    const h = await headers();
    const path = h.get("x-pathname") ?? "/";
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  if (u.role !== "admin" && roles.length && !roles.includes(u.role)) redirect("/");
  return u;
}

export const ADMIN_SHOP_COOKIE = "fm_admin_shop";

/** Магазин для кабинета: у владельца — свой, у админа — выбранный в админке. */
export async function requireShop() {
  const u = await requireRole("shop");
  let s;
  if (u.role === "admin") {
    const id = (await cookies()).get(ADMIN_SHOP_COOKIE)?.value;
    s = id && /^[0-9a-f-]{36}$/.test(id) ? await db.query.shops.findFirst({ where: eq(shops.id, id) }) : undefined;
    if (!s) redirect("/admin/shops");
  } else {
    s = await db.query.shops.findFirst({ where: eq(shops.ownerId, u.id) });
    if (!s) redirect("/");
  }
  return { user: u, shop: s };
}

// Простое ограничение попыток входа (на один процесс).
const attempts = new Map<string, { n: number; until: number }>();
export function loginThrottle(key: string) {
  const now = Date.now();
  const a = attempts.get(key);
  if (a && a.until > now && a.n >= 8) return false;
  if (!a || a.until <= now) attempts.set(key, { n: 1, until: now + 10 * 60e3 });
  else a.n++;
  return true;
}
export function loginReset(key: string) {
  attempts.delete(key);
}
