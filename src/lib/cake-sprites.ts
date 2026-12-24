/*
  Детали торта, коробки и шары, заранее отрендеренные в 3D (scripts/cake-sprites.py, картинки в public/cake).
  В картинке нет цветов: пять серых полос — свет, блик, доли второго и третьего цвета, непрозрачность.
  Цвета продавца подставляем здесь, поэтому одной картинки хватает на любой цвет.
*/
import meta from "./cake-sprites.json";
import { type Ctx, hexToRgb, ready } from "./draw";

type Frame = { w: number; h: number; /** точка опоры в кадре */ x: number; y: number; /** пикселей на сантиметр */ k: number };
const FRAMES: Record<string, Frame> = meta;

/** Картинки деталей по имени; null — ещё не загружена. */
export type Sprites = Record<string, HTMLImageElement | null>;
/** Основной цвет, второй (корж, крем, листья) и третий (начинка, семечки). */
export type Paint = [string, string?, string?];

export const spriteUrl = (name: string) => `/cake/${name}.webp`;

const SHADE_MAX = 1.6, SPEC_MAX = 2; // как в scripts/cake-sprites.py
const LIGHT = [1.2, 1.16, 1.1]; // чуть тёплый свет
const LUT = 2048, LIN_MAX = 2.5;

const linear = (v: number) => Math.pow(v / 255, 2.2);

/** Яркость → число для экрана; пересвет мягко сжимается, чтобы белый крем не терял рельеф. */
let screen: Uint8ClampedArray | null = null;
function toScreen() {
  if (screen) return screen;
  screen = new Uint8ClampedArray(LUT);
  for (let i = 0; i < LUT; i++) {
    let x = (i / (LUT - 1)) * LIN_MAX;
    if (x > 0.8) x = 0.8 + 0.2 * (1 - Math.exp(-(x - 0.8) / 0.2));
    screen[i] = 255 * Math.pow(x, 1 / 2.2);
  }
  return screen;
}

/** Для каждого уровня света — цвет поверхности. Тени насыщеннее, чем освещённые места, как у крема и бисквита. */
function ramp(hex: string) {
  const c = hexToRgb(hex).map(linear), top = Math.max(...c);
  return c.map((v, ch) => Float32Array.from({ length: 256 }, (_, i) => v * LIGHT[ch] * Math.pow((i / 255) ** 2 * SHADE_MAX, 1 + 0.55 * (top - v))));
}

const cache = new Map<string, HTMLCanvasElement>();
const CACHE = 80;

/** Деталь в нужных цветах шириной w пикселей. */
function painted(img: HTMLImageElement, name: string, paint: Paint, w: number): HTMLCanvasElement {
  const key = `${name}|${paint.join("|")}|${w}`;
  const known = cache.get(key);
  if (known) { cache.delete(key); cache.set(key, known); return known; }
  const f = FRAMES[name], h = Math.max(1, Math.round((w * f.h) / f.w));
  const src = document.createElement("canvas");
  src.width = w; src.height = h * 5;
  const sx = src.getContext("2d", { willReadFrequently: true })!;
  sx.imageSmoothingQuality = "high";
  sx.drawImage(img, 0, 0, w, h * 5);
  const d = sx.getImageData(0, 0, w, h * 5).data;
  const out = document.createElement("canvas");
  out.width = w; out.height = h;
  const ox = out.getContext("2d")!, res = ox.createImageData(w, h), o = res.data;
  const [a, b, c] = [paint[0], paint[1] ?? paint[0], paint[2] ?? paint[0]].map(ramp);
  const gloss = Float32Array.from({ length: 256 }, (_, i) => Math.max(0, (i / 255) ** 2 * SPEC_MAX - 0.012) * 0.85);
  const lut = toScreen(), n = w * h * 4, k = (LUT - 1) / LIN_MAX;
  for (let i = 0; i < n; i += 4) {
    const alpha = d[i + n * 4];
    if (!alpha) continue;
    const s = d[i], g = gloss[d[i + n]], m2 = d[i + n * 2] / 255, m3 = d[i + n * 3] / 255, m1 = Math.max(0, 1 - m2 - m3);
    for (let ch = 0; ch < 3; ch++) o[i + ch] = lut[Math.min(LUT - 1, ((a[ch][s] * m1 + b[ch][s] * m2 + c[ch][s] * m3 + g) * k) | 0)];
    o[i + 3] = alpha;
  }
  ox.putImageData(res, 0, 0);
  cache.set(key, out);
  if (cache.size > CACHE) cache.delete(cache.keys().next().value!);
  return out;
}

/** Где окажется низ детали относительно точки опоры: середина и ширина, пикселей холста. */
export function spriteFoot(name: string, px: number) {
  const f = FRAMES[name], k = px / f.k;
  return { x: (f.w / 2 - f.x) * k, y: (f.h - f.y) * k - 0.15 * px, w: f.w * k };
}

/** Точка опоры и масштаб, чтобы деталь целиком встала в середину квадратного значка. */
export function spriteFit(name: string, size: number) {
  const f = FRAMES[name], k = size / Math.max(f.w, f.h);
  return { x: size / 2 + (f.x - f.w / 2) * k, y: size / 2 + (f.y - f.h / 2) * k, px: f.k * k };
}

/** Рисует деталь точкой опоры в (x, y); px — пикселей холста на сантиметр, stretch — во сколько раз вытянуть вверх. */
export function drawSprite(ctx: Ctx, sprites: Sprites, name: string, paint: Paint, x: number, y: number, px: number, stretch = 1) {
  const img = sprites[name], f = FRAMES[name];
  if (!f || !ready(img)) return;
  const k = px / f.k, zoom = ctx.getTransform().a || 1;
  const pic = painted(img, name, paint, Math.max(1, Math.min(f.w, Math.round(f.w * k * zoom))));
  ctx.drawImage(pic, x - f.x * k, y - f.y * k * stretch, f.w * k, f.h * k * stretch);
}
