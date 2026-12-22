// Общие мелочи для рисования на canvas: цвета, случайность с зерном, картинки.
import { subjectBox } from "./cutout";

export type Ctx = CanvasRenderingContext2D;

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
  if (!m) return [200, 200, 200];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

/** Светлее (k > 0) или темнее (k < 0). */
export function shade(hex: string, k: number, a = 1) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgba(${f(r)},${f(g)},${f(b)},${a})`;
}

/** То же, что shade, но результат — снова #rrggbb. */
export function mix(hex: string, k: number) {
  return "#" + hexToRgb(hex).map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, "0")).join("");
}

/** Светлый ли цвет — чтобы выбрать цвет надписи поверх него. */
export function isLight(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

/** Надпись в несколько строк, вписанная в прямоугольник w × h с центром в (x, y). */
export function fitText(ctx: Ctx, text: string, x: number, y: number, w: number, h: number, maxSize: number, family = "'Nunito Variable', system-ui, sans-serif") {
  const words = text.trim().split(/\s+/);
  const wrap = () => {
    const rows: string[] = [];
    for (const word of words) {
      const last = rows[rows.length - 1];
      if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= w) rows[rows.length - 1] = `${last} ${word}`;
      else rows.push(word);
    }
    return rows;
  };
  let size = maxSize, rows: string[] = [];
  for (; size > 6; size -= 1) {
    ctx.font = `800 ${size}px ${family}`;
    rows = wrap();
    if (rows.length * size * 1.1 <= h && rows.every((r) => ctx.measureText(r).width <= w)) break;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  rows.forEach((r, i) => ctx.fillText(r, x, y + (i - (rows.length - 1) / 2) * size * 1.1));
  ctx.textBaseline = "alphabetic";
}

/** Прозрачность картинки, уменьшенной до 300 px. null — картинку нельзя прочитать. */
export function readAlpha(img: HTMLImageElement) {
  const W = img.naturalWidth, H = img.naturalHeight;
  const k = Math.min(1, 300 / Math.max(W, H));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
  try {
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const alpha = new Uint8Array(c.width * c.height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = d[i * 4 + 3];
    return { alpha, w: c.width, h: c.height, k };
  } catch {
    return null; // холст «испачкан»
  }
}

type Rect = { x: number; y: number; w: number; h: number };
const subjects = new WeakMap<HTMLImageElement, Rect>();
/** Где на вырезанном фото сам предмет, в пикселях фото. */
export function subjectRect(img: HTMLImageElement): Rect {
  const cached = subjects.get(img);
  if (cached) return cached;
  let r: Rect = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
  const a = readAlpha(img);
  const b = a && subjectBox(a.alpha, a.w, a.h);
  if (a && b) r = { x: b.left / a.k, y: b.top / a.k, w: b.width / a.k, h: b.height / a.k };
  subjects.set(img, r);
  return r;
}

export const ready = (img?: HTMLImageElement | null): img is HTMLImageElement => !!img && img.complete && img.naturalWidth > 0;
