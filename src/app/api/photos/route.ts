import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { bouquets, items, photos, postcards, shops } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { acceptUpload, UserError } from "@/lib/photos";
import { removeStored } from "@/lib/storage";

const json = (b: unknown, status = 200) => Response.json(b, { status });

/** Загрузка фото для цветка/обёртки/ленты, готового букета, открытки или логотипа магазина. */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return json({ error: "Нужен вход" }, 401);
  const fd = await req.formData();
  const shopId = String(fd.get("shopId") ?? "");
  const target = String(fd.get("target") ?? "");
  const targetId = String(fd.get("targetId") ?? "");
  const file = fd.get("file");
  if (!(file instanceof File)) return json({ error: "Выберите файл" }, 400);

  const shop = await db.query.shops.findFirst({ where: eq(shops.id, shopId) });
  if (!shop || (user.role !== "admin" && shop.ownerId !== user.id)) return json({ error: "Нет доступа" }, 403);

  let oldPhotoId: string | null = null;
  if (target === "item") {
    const it = await db.query.items.findFirst({ where: and(eq(items.id, targetId), eq(items.shopId, shopId)) });
    if (!it) return json({ error: "Позиция не найдена" }, 404);
    if (it.isStandard) return json({ error: "Для стандартной позиции фото не нужно" }, 400);
    oldPhotoId = it.photoId;
  } else if (target === "bouquet") {
    const b = await db.query.bouquets.findFirst({ where: and(eq(bouquets.id, targetId), eq(bouquets.shopId, shopId)) });
    if (!b) return json({ error: "Букет не найден" }, 404);
    oldPhotoId = b.photoId;
  } else if (target === "postcard") {
    const pc = await db.query.postcards.findFirst({ where: and(eq(postcards.id, targetId), eq(postcards.shopId, shopId)) });
    if (!pc) return json({ error: "Открытка не найдена" }, 404);
    oldPhotoId = pc.photoId;
  } else if (target === "logo") {
    oldPhotoId = shop.logoPhotoId;
  } else return json({ error: "Неизвестная цель" }, 400);

  try {
    const p = await acceptUpload(file, { shopId, purpose: target === "logo" ? "logo" : target === "bouquet" ? "bouquet" : target === "postcard" ? "postcard" : "item", cutout: target === "item" });
    if (target === "item") await db.update(items).set({ photoId: p.id }).where(eq(items.id, targetId));
    else if (target === "bouquet") await db.update(bouquets).set({ photoId: p.id }).where(eq(bouquets.id, targetId));
    else if (target === "postcard") await db.update(postcards).set({ photoId: p.id }).where(eq(postcards.id, targetId));
    else await db.update(shops).set({ logoPhotoId: p.id }).where(eq(shops.id, shopId));
    if (oldPhotoId) {
      const old = await db.query.photos.findFirst({ where: eq(photos.id, oldPhotoId) });
      if (old) {
        await db.delete(photos).where(eq(photos.id, old.id));
        await removeStored(old.originalPath);
        await removeStored(old.processedPath);
      }
    }
    return json({ id: p.id, status: p.status });
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: "Не удалось загрузить фото" }, 500);
  }
}
