// Обработка изображений без зависимостей от Next — используется сервером и скриптами.
import path from "node:path";
import sharp from "sharp";
import { subjectBox } from "./cutout";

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

async function alphaOf(png: Buffer) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const alpha = new Uint8Array(info.width * info.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
  return { alpha, width: info.width, height: info.height };
}

/**
 * Вырезает предмет. Если он занимает меньше половины кадра, вырезаем второй раз из приближённого оригинала:
 * иначе маленький цветок на большом фото выйдет размытым. У платного remove.bg каждый вызов стоит денег, там — один проход.
 */
export async function cutoutSubject(input: Buffer): Promise<Buffer> {
  const first = await removeBackground(input);
  if ((process.env.PHOTO_PROVIDER ?? "local") !== "local") return first;
  const { alpha, width, height } = await alphaOf(first);
  const box = subjectBox(alpha, width, height);
  if (!box || Math.max(box.width / width, box.height / height) > 0.5) return first;
  const upright = await sharp(input).rotate().toBuffer({ resolveWithObject: true });
  const k = upright.info.width / width;
  if (k <= 1.05) return first; // крупнее оригинала не станет
  const m = Math.max(box.width, box.height) * 0.15;
  const left = Math.max(0, Math.round((box.left - m) * k)), top = Math.max(0, Math.round((box.top - m) * k));
  return removeBackground(await sharp(upright.data).extract({
    left, top,
    width: Math.min(upright.info.width - left, Math.round((box.width + m * 2) * k)),
    height: Math.min(upright.info.height - top, Math.round((box.height + m * 2) * k)),
  }).toBuffer());
}

/** «Идеализация» вырезанного объекта: проверка, обрезка пустых краёв, мягкая цветокоррекция, резкость. */
export async function idealizeCutout(png: Buffer): Promise<Buffer> {
  const { alpha, width, height } = await alphaOf(png);
  let filled = 0;
  for (const a of alpha) if (a > 128) filled++;
  const ratio = filled / (width * height);
  if (ratio < 0.004) throw new UserError("Не удалось выделить предмет на фото. Снимите его крупнее на однотонном фоне");
  if (ratio > 0.97) throw new UserError("Фон не отделился от предмета. Снимите на контрастном однотонном фоне");
  const box = subjectBox(alpha, width, height);
  if (!box) throw new UserError("Не удалось выделить предмет на фото. Снимите его крупнее на однотонном фоне");
  // полупрозрачная дымка вокруг предмета — остатки фона: убираем её, а край оставляем мягким
  const { data, info } = await sharp(png).ensureAlpha().extract(box).raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) data[i] = Math.max(0, Math.min(255, Math.round(((data[i] - 70) / 130) * 255)));
  const trimmed = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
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
