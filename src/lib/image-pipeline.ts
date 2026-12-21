// Обработка изображений без зависимостей от Next — используется сервером и скриптами.
import path from "node:path";
import sharp from "sharp";

export class UserError extends Error {}

export async function removeBackground(input: Buffer): Promise<Buffer> {
  const provider = process.env.PHOTO_PROVIDER ?? "local";
  const src = await sharp(input).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).png().toBuffer();
  if (provider === "removebg") {
    const key = process.env.REMOVEBG_API_KEY;
    if (!key) throw new Error("REMOVEBG_API_KEY не задан");
    const fd = new FormData();
    fd.append("image_file", new Blob([new Uint8Array(src)]), "photo.png");
    fd.append("size", "auto");
    const r = await fetch("https://api.remove.bg/v1.0/removebg", { method: "POST", headers: { "X-Api-Key": key }, body: fd });
    if (!r.ok) throw new Error(`remove.bg ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  }
  // Локальная модель (@imgly/background-removal-node, лицензия AGPL-3.0).
  const mod = await import("@imgly/background-removal-node");
  const publicPath = "file://" + path.resolve(process.cwd(), "node_modules/@imgly/background-removal-node/dist") + "/";
  const blob = await mod.removeBackground(new Blob([new Uint8Array(src)], { type: "image/png" }), { publicPath, output: { format: "image/png" } });
  return Buffer.from(await blob.arrayBuffer());
}

/** «Идеализация» вырезанного объекта: проверка, обрезка пустых краёв, мягкая цветокоррекция, резкость. */
export async function idealizeCutout(png: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let filled = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) filled++;
  const ratio = filled / (info.width * info.height);
  if (ratio < 0.004) throw new UserError("Не удалось выделить предмет на фото. Снимите его крупнее на однотонном фоне");
  if (ratio > 0.97) throw new UserError("Фон не отделился от предмета. Снимите на контрастном однотонном фоне");
  const trimmed = await sharp(png).trim({ threshold: 1 }).toBuffer();
  return sharp(trimmed)
    .resize(900, 900, { fit: "inside", withoutEnlargement: true })
    .modulate({ saturation: 1.06, brightness: 1.02 })
    .sharpen({ sigma: 0.6 })
    .webp({ quality: 88, alphaQuality: 90 })
    .toBuffer();
}

export async function idealizePhoto(buf: Buffer, size: number, cover?: { w: number; h: number }): Promise<Buffer> {
  let img = sharp(buf).rotate();
  img = cover ? img.resize(cover.w, cover.h, { fit: "cover", position: "attention" }) : img.resize(size, size, { fit: "inside", withoutEnlargement: true });
  return img.normalise({ lower: 1, upper: 99 }).modulate({ saturation: 1.05 }).sharpen({ sigma: 0.5 }).webp({ quality: 86 }).toBuffer();
}
