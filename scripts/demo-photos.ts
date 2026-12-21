/* Демо-фото для тестовых магазинов (Unsplash, бесплатная лицензия Unsplash).
   Скачивает фото, прогоняет через тот же конвейер, что и фото магазинов
   (удаление фона ИИ + выравнивание), и привязывает к цветам и готовым букетам.
   Запуск: npm run photos:demo (нужен доступ к images.unsplash.com). */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { idealizeCutout, idealizePhoto, removeBackground } from "../src/lib/image-pipeline";

const { shops, items, bouquets, photos } = schema;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });
const STORAGE = path.resolve(process.env.STORAGE_DIR ?? "./storage");
const CACHE = path.join(STORAGE, "demo-cache");

const u = (id: string, w = 1600) => `https://images.unsplash.com/${id}?fm=jpg&q=85&w=${w}`;

const FLOWERS: Record<string, string> = {
  "Роза красная": u("photo-1644063097719-758e8e6b765f"),
  "Роза кремовая": u("photo-1743356629129-c79bc624e07a", 3000),
  "Пион розовый": u("photo-1556807182-1a42c64b8283", 2000),
  "Тюльпан розовый": u("photo-1520763185298-1b434c919102"),
  "Хризантема кустовая": u("photo-1606041008023-472dfb5e530f"),
  "Гербера": u("photo-1621628521890-ebbf656c6a32"),
};
// по одному варианту на каждый из трёх демо-магазинов
const BOUQUETS: Record<string, string[]> = {
  "Нежность": ["photo-1680563094046-5d846e2c59d1", "photo-1644248422980-8e0eb75a1557", "photo-1523693916903-027d144a2b7d"],
  "Классика": ["photo-1548094967-e25a127d1f6d", "photo-1512056495345-913a0c261dc8", "photo-1589095181425-c038b3871b6a"],
  "Весна": ["photo-1615385639736-362b69696227", "photo-1619962992057-be492a5816f6", "photo-1586554978186-deffc54a0a5c"],
  "Утро": ["photo-1557925923-6885735abfb1", "photo-1608027790251-5e0c80d043d9", "photo-1494337095615-b5f370aad75f"],
};
const SHOP_ORDER = ["orange", "bloom-almaty", "tulpan"];

async function fetchCached(url: string) {
  await mkdir(CACHE, { recursive: true });
  const file = path.join(CACHE, url.split("/").pop()!.split("?")[0] + ".jpg");
  try { return await readFile(file); } catch { /* качаем */ }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Не удалось скачать ${url}: ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  await writeFile(file, buf);
  return buf;
}

async function store(dir: string, buf: Buffer, ext: string) {
  const rel = path.posix.join(dir, `${randomUUID()}.${ext}`);
  await mkdir(path.join(STORAGE, dir), { recursive: true });
  await writeFile(path.join(STORAGE, rel), buf);
  return rel;
}

async function attach(shopId: string, purpose: string, cutout: boolean, original: Buffer, processed: Buffer) {
  const meta = await sharp(processed).metadata();
  const originalPath = await store("originals", await sharp(original).resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer(), "jpg");
  const processedPath = await store("processed", processed, "webp");
  const [p] = await db.insert(photos).values({ shopId, purpose, cutout, originalPath, processedPath, width: meta.width, height: meta.height, status: "ready", moderation: "approved" }).returning();
  return p.id;
}

async function main() {
  const cut = new Map<string, Buffer>();
  for (const [name, url] of Object.entries(FLOWERS)) {
    process.stdout.write(`Цветок «${name}»: вырезаю фон… `);
    const src = await fetchCached(url);
    cut.set(name, await idealizeCutout(await removeBackground(src)));
    console.log("готово");
  }
  for (const [si, slug] of SHOP_ORDER.entries()) {
    const shop = await db.query.shops.findFirst({ where: eq(shops.slug, slug) });
    if (!shop) continue;
    for (const [name, url] of Object.entries(FLOWERS)) {
      const it = await db.query.items.findFirst({ where: and(eq(items.shopId, shop.id), eq(items.name, name)) });
      if (!it || it.photoId) continue;
      const id = await attach(shop.id, "item", true, await fetchCached(url), cut.get(name)!);
      await db.update(items).set({ photoId: id }).where(eq(items.id, it.id));
    }
    for (const [name, ids] of Object.entries(BOUQUETS)) {
      const b = await db.query.bouquets.findFirst({ where: and(eq(bouquets.shopId, shop.id), eq(bouquets.name, name)) });
      if (!b || b.photoId) continue;
      const src = await fetchCached(u(ids[si % ids.length], 1400));
      const id = await attach(shop.id, "bouquet", false, src, await idealizePhoto(src, 1400, { w: 1000, h: 1200 }));
      await db.update(bouquets).set({ photoId: id }).where(eq(bouquets.id, b.id));
    }
    console.log(`Магазин ${shop.name}: фото привязаны`);
  }
}

main().then(() => pool.end()).catch((e) => { console.error(e); pool.end(); process.exit(1); });
