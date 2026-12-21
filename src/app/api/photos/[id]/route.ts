import { eq } from "drizzle-orm";
import { db } from "@/db";
import { photos, shops } from "@/db/schema";
import { getUser } from "@/lib/auth";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Нужен вход" }, { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return Response.json({ error: "Не найдено" }, { status: 404 });
  const p = await db.query.photos.findFirst({ where: eq(photos.id, id) });
  if (!p) return Response.json({ error: "Не найдено" }, { status: 404 });
  if (user.role !== "admin") {
    const s = p.shopId ? await db.query.shops.findFirst({ where: eq(shops.id, p.shopId) }) : null;
    if (!s || s.ownerId !== user.id) return Response.json({ error: "Нет доступа" }, { status: 403 });
  }
  return Response.json({ status: p.status, moderation: p.moderation, error: p.error }, { headers: { "Cache-Control": "no-store" } });
}
