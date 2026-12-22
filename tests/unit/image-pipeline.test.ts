import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { flowerHead, subjectBox } from "../../src/lib/cutout";
import { idealizeCutout } from "../../src/lib/image-pipeline";

/** Прозрачный кадр с непрозрачным прямоугольником и «мусором» после вырезания фона. */
function frame(w: number, h: number, box: { x: number; y: number; w: number; h: number }, noise: [number, number, number][]) {
  const d = Buffer.alloc(w * h * 4);
  for (let y = box.y; y < box.y + box.h; y++) for (let x = box.x; x < box.x + box.w; x++) d.set([240, 220, 190, 255], (y * w + x) * 4);
  for (const [x, y, a] of noise) d.set([200, 200, 200, a], (y * w + x) * 4);
  return sharp(d, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

describe("обрезка вырезанного фото", () => {
  it("почти прозрачные следы и отдельные точки не мешают обрезать по цветку", async () => {
    const png = await frame(400, 400, { x: 20, y: 40, w: 60, h: 90 }, [[399, 399, 12], [0, 0, 30], [380, 200, 255], [381, 200, 255]]);
    const meta = await sharp(await idealizeCutout(png)).metadata();
    expect([meta.width, meta.height]).toEqual([60, 90]);
  });

  it("крупные отдельные части предмета сохраняются", () => {
    const a = new Uint8Array(100 * 10);
    for (let y = 0; y < 10; y++) for (let x = 0; x < 100; x++) if (x < 30 || x >= 80) a[y * 100 + x] = 255;
    expect(subjectBox(a, 100, 10)).toEqual({ left: 0, top: 0, width: 100, height: 10 });
  });

  it("пустой кадр — нет рамки", () => {
    expect(subjectBox(new Uint8Array(100), 10, 10)).toBeNull();
  });

  /** Маска: '#' — цветок, '.' — пусто. */
  const mask = (rows: string[]) => Uint8Array.from(rows.join(""), (c) => (c === "#" ? 255 : 0));

  it("находит головку цветка со стеблем, даже если фото почти квадратное и цветок в углу", () => {
    const rows = Array.from({ length: 40 }, (_, y) => (y < 12 ? "#".repeat(12) : y < 34 ? "." .repeat(5) + "##" + "." .repeat(5) : ".".repeat(12)) + ".".repeat(28));
    expect(flowerHead(mask(rows), 40, 40)).toEqual({ x: 0, y: 0, w: 12, h: 12, profile: true });
  });

  it("цветок, снятый сверху, берётся целиком", () => {
    const rows = Array.from({ length: 10 }, () => ".########.");
    expect(flowerHead(mask(rows), 10, 10)).toEqual({ x: 1, y: 0, w: 8, h: 10, profile: false });
  });
});
