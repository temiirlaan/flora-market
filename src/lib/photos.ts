import "server-only";
import sharp from "sharp";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { saveFile, readStored } from "./storage";
import { idealizeCutout, idealizePhoto, removeBackground, UserError } from "./image-pipeline";
export { UserError };

export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const OK_FORMATS = new Set(["jpeg", "png", "webp", "heif", "avif"]);

export type PhotoPurpose = "item" | "bouquet" | "logo" | "postcard";

/**
 * Принимает файл, сохраняет оригинал и ставит в обработку.
 * cutout=true — вырезать фон (цветы, обёртки, банты).
 */
export async function acceptUpload(file: File, opts: { shopId: string | null; purpose: PhotoPurpose; cutout: boolean }) {
  if (!file || file.size === 0) throw new UserError("Выберите файл");
  if (file.size > MAX_UPLOAD_BYTES) throw new UserError("Файл больше 12 МБ");
  const buf = Buffer.from(await file.arrayBuffer());
  let meta: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
  try {
    meta = await sharp(buf).metadata();
  } catch {
    throw new UserError("Это не похоже на изображение");
  }
  if (!meta.format || !OK_FORMATS.has(meta.format)) throw new UserError("Поддерживаются JPG, PNG, WebP и HEIC");
  const minSide = Math.min(meta.width ?? 0, meta.height ?? 0);
  if (minSide < 300) throw new UserError("Слишком маленькое фото: нужно хотя бы 600 px по короткой стороне");

  const original = await sharp(buf).rotate().resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
  const originalPath = await saveFile("originals", "jpg", original);
  const auto = process.env.AUTO_APPROVE_PHOTOS === "true";
  const [row] = await db.insert(photos).values({
    shopId: opts.shopId, purpose: opts.purpose, cutout: opts.cutout, originalPath,
    status: "processing", moderation: auto ? "approved" : "pending",
  }).returning();
  // Обработка идёт в фоне: сервер живёт постоянно (Docker / node), поэтому промис доработает.
  void processPhoto(row.id).catch((e) => console.error("photo processing failed", row.id, e));
  return row;
}


export async function processPhoto(id: string) {
  const p = await db.query.photos.findFirst({ where: eq(photos.id, id) });
  if (!p) return;
  try {
    const input = await readStored(p.originalPath);
    let out: Buffer;
    if (p.cutout) out = await idealizeCutout(await removeBackground(input));
    else out = p.purpose === "logo" ? await idealizePhoto(input, 512, { w: 512, h: 512 }) : await idealizePhoto(input, 1400, { w: 1000, h: 1200 });
    const meta = await sharp(out).metadata();
    const processedPath = await saveFile("processed", "webp", out);
    await db.update(photos).set({ processedPath, width: meta.width, height: meta.height, status: "ready", error: null }).where(eq(photos.id, id));
  } catch (e) {
    const msg = e instanceof UserError ? e.message : "Не удалось обработать фото, попробуйте другое";
    if (!(e instanceof UserError)) console.error(e);
    await db.update(photos).set({ status: "failed", error: msg }).where(eq(photos.id, id));
  }
}
