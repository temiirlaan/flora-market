/*
  Рендер букета на canvas.
  Цветы — вырезанные фото магазина. Каждый цветок ставится стеблем в точку связки
  и поворачивается к своему месту в «куполе» букета, как в настоящем букете.
  Глубина: верхние (дальние) головки рисуются первыми, чуть меньше и темнее.
  Обёртка — два слоя (задний и передний), между ними зелень и цветы.
*/

import type { CatalogItem, Composition } from "./types";

export const CANVAS_W = 600;
export const CANVAS_H = 720;

export type RenderFlower = { id: string; color: string; count: number; img?: HTMLImageElement | null };
export type RenderWrapper = { color: string; transparent: boolean; img?: HTMLImageElement | null } | null;
export type RenderRibbon = { color: string; img?: HTMLImageElement | null } | null;
export type RenderInput = {
  flowers: RenderFlower[];
  wrapper: RenderWrapper;
  ribbon: RenderRibbon;
  doubleLayer: boolean;
  background?: string | null;
  /** Подписи на холсте (язык и цвет темы). Без них — по-русски, цвет какао. */
  text?: { empty: string; tooMany: (shown: number, total: number) => string; color: string };
};

const MAX_DRAWN = 90; // больше головок не видно глазу, а рисовать дорого

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i);
  if (!m) return [200, 200, 200];
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}
function shade(hex: string, k: number, a = 1) {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgba(${f(r)},${f(g)},${f(b)},${a})`;
}

let noiseTile: HTMLCanvasElement | null = null;
function noise(): HTMLCanvasElement {
  if (noiseTile) return noiseTile;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const d = x.createImageData(128, 128);
  const r = rng(7);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 110 + r() * 145;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  // волокна бумаги
  x.globalAlpha = 0.18;
  x.strokeStyle = "#5a4a3a";
  for (let i = 0; i < 60; i++) {
    x.beginPath();
    const sx = r() * 128, sy = r() * 128, l = 4 + r() * 14, a = r() * Math.PI;
    x.moveTo(sx, sy);
    x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l);
    x.stroke();
  }
  noiseTile = c;
  return c;
}

type Geo = { cx: number; cy: number; rx: number; ry: number; bindY: number };

function geometry(n: number): Geo {
  const rx = Math.min(215, 78 + 21 * Math.sqrt(Math.max(1, n)));
  return { cx: CANVAS_W / 2, cy: 250 + (215 - rx) * 0.25, rx, ry: rx * 0.62, bindY: 540 };
}

/** Позиции головок: равномерно по эллипсу купола (золотой угол). */
function headPositions(n: number, g: Geo, seed: number) {
  const r = rng(seed);
  const out: { x: number; y: number; depth: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n);
    const a = i * 2.39996 + (r() - 0.5) * 0.35;
    const jitter = 1 + (r() - 0.5) * 0.08;
    const x = g.cx + Math.cos(a) * t * g.rx * jitter;
    const y = g.cy + Math.sin(a) * t * g.ry * jitter - (1 - t) * 18; // центр купола чуть выше
    out.push({ x, y, depth: y });
  }
  return out;
}

function fillPaper(ctx: CanvasRenderingContext2D, w: NonNullable<RenderWrapper>, box: { x: number; y: number; w: number; h: number }, tone: number) {
  if (w.transparent) {
    ctx.fillStyle = "rgba(214,232,244,0.20)";
    ctx.fill();
    ctx.save();
    ctx.clip();
    // блики целлофана
    const r = rng(3);
    for (let i = 0; i < 7; i++) {
      const x = box.x + r() * box.w, gw = 8 + r() * 26;
      const g = ctx.createLinearGradient(x - gw, 0, x + gw, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, `rgba(255,255,255,${0.25 + r() * 0.35})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - gw, box.y, gw * 2, box.h);
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = "rgba(120,150,170,0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();
    return;
  }
  const g = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
  g.addColorStop(0, shade(w.color, 0.12 + tone));
  g.addColorStop(0.5, shade(w.color, tone));
  g.addColorStop(1, shade(w.color, -0.18 + tone));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // фактура бумаги
  ctx.globalAlpha = 0.09;
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = ctx.createPattern(noise(), "repeat")!;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.globalCompositeOperation = "source-over";
  // складки
  const r = rng(11);
  for (let i = 0; i < 3; i++) {
    const x = box.x + box.w * (0.2 + i * 0.3 + (r() - 0.5) * 0.12);
    const fw = 18 + r() * 26;
    const fg = ctx.createLinearGradient(x - fw, 0, x + fw, 0);
    fg.addColorStop(0, "rgba(0,0,0,0)");
    fg.addColorStop(0.48, "rgba(0,0,0,0.07)");
    fg.addColorStop(0.52, "rgba(255,255,255,0.10)");
    fg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = fg;
    ctx.fillRect(x - fw, box.y, fw * 2, box.h);
  }
  ctx.restore();
  ctx.strokeStyle = shade(w.color, -0.3, 0.5);
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** Один лист бумаги: узкий низ у точки связки, широкий волнистый верх. Рисуется в повёрнутой системе координат. */
function sheet(
  ctx: CanvasRenderingContext2D, w: NonNullable<RenderWrapper>, bx: number, by: number,
  angle: number, len: number, width: number, tone: number, seed: number, shadow = false,
) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(angle);
  const r = rng(seed);
  const half = width / 2, w0 = 16;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-w0, 0);
    ctx.quadraticCurveTo(-half * 0.55, -len * 0.5, -half, -len + (r() - 0.5) * 10);
    const bumps = 3;
    for (let i = 0; i < bumps; i++) {
      const x0 = -half + (i * width) / bumps, x1 = -half + ((i + 1) * width) / bumps;
      ctx.quadraticCurveTo((x0 + x1) / 2, -len - 14 - r() * 16, x1, -len + (r() - 0.5) * 12);
    }
    ctx.quadraticCurveTo(half * 0.55, -len * 0.5, w0, 0);
    ctx.closePath();
  };
  if (shadow) {
    ctx.save();
    ctx.shadowColor = "rgba(40,20,30,0.22)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    path();
    ctx.fillStyle = w.transparent ? "rgba(255,255,255,0.01)" : shade(w.color, tone);
    ctx.fill();
    ctx.restore();
  }
  path();
  fillPaper(ctx, w, { x: -half - 10, y: -len - 30, w: width + 20, h: len + 30 }, tone);
  ctx.restore();
}

function backLayer(ctx: CanvasRenderingContext2D, g: Geo, w: NonNullable<RenderWrapper>, double: boolean) {
  const { cx, cy, rx, ry, bindY } = g;
  const len = bindY - (cy - ry - 25);
  if (w.img) {
    const iw = (rx + 60) * 2, ih = len + 30;
    ctx.save();
    ctx.filter = "brightness(0.82)";
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(w.img, -iw / 2, bindY - ih, iw, ih);
    ctx.restore();
    return;
  }
  if (double) {
    sheet(ctx, w, cx, bindY, -0.5, len * 1.02, rx * 1.05, 0.12, 31);
    sheet(ctx, w, cx, bindY, 0.5, len * 1.02, rx * 1.05, 0.12, 37);
  }
  sheet(ctx, w, cx, bindY, -0.3, len, rx * 1.1, -0.08, 17);
  sheet(ctx, w, cx, bindY, 0.3, len, rx * 1.1, -0.1, 19);
  sheet(ctx, w, cx, bindY, 0, len * 1.03, rx * 1.15, -0.16, 23);
}

function frontLayer(ctx: CanvasRenderingContext2D, g: Geo, w: NonNullable<RenderWrapper>) {
  const { cx, cy, rx, ry, bindY } = g;
  const top = cy + ry * 0.62;
  if (w.img) {
    const iw = (rx + 40) * 2, ih = bindY - top + 70;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 18;
    ctx.drawImage(w.img, cx - iw / 2, top - 40, iw, ih);
    ctx.restore();
    return;
  }
  const len = bindY - top + 10;
  // два листа крест-накрест, как заворачивает флорист
  sheet(ctx, w, cx + 6, bindY + 6, -0.26, len, rx * 1.25, 0.02, 5, true);
  sheet(ctx, w, cx - 6, bindY + 6, 0.26, len * 0.96, rx * 1.25, 0.06, 7, true);
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, wid: number, ang: number, col: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const g = ctx.createLinearGradient(-wid, 0, wid, 0);
  g.addColorStop(0, shade(col, -0.25));
  g.addColorStop(0.5, shade(col, 0.08));
  g.addColorStop(1, shade(col, -0.15));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(wid, -len * 0.5, 0, -len);
  ctx.quadraticCurveTo(-wid, -len * 0.5, 0, 0);
  ctx.fill();
  ctx.strokeStyle = shade(col, -0.35, 0.5);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -len * 0.92);
  ctx.stroke();
  ctx.restore();
}

function greenery(ctx: CanvasRenderingContext2D, g: Geo, seed: number) {
  const r = rng(seed);
  const cols = ["#4f6b57", "#6a8a6f", "#3f5a46", "#7d9a7a"];
  const n = Math.round(10 + g.rx / 9);
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI + (r() - 0.5) * 0.2; // верхняя полудуга
    const x = g.cx + Math.cos(a) * g.rx * 0.95;
    const y = g.cy + Math.sin(a) * g.ry * 0.95 + 10;
    const ang = Math.atan2(x - g.cx, g.bindY - y) + (r() - 0.5) * 0.3;
    leaf(ctx, x, y + 30, 60 + r() * 40, 14 + r() * 8, ang, cols[i % cols.length]);
  }
}


const heads = new WeakMap<HTMLImageElement, { x: number; y: number; w: number; h: number }>();
/** Область головки цветка на вырезанном фото (верхняя непрозрачная часть). */
function headRect(img: HTMLImageElement) {
  const cached = heads.get(img);
  if (cached) return cached;
  const W = img.naturalWidth, H = img.naturalHeight;
  let r = { x: 0, y: 0, w: W, h: H };
  if (H / W > 1.3) {
    try {
      const k = Math.min(1, 300 / W);
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
      const x = c.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(img, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      const op = (px: number, py: number) => d[(py * c.width + px) * 4 + 3] > 60;
      let y0 = 0;
      outer: for (; y0 < c.height; y0++) for (let px = 0; px < c.width; px++) if (op(px, y0)) break outer;
      // идём вниз от верха, пока ширина не сузится до стебля — это конец головки
      let minX = c.width, maxX = 0, maxW = 0, y1 = y0;
      for (let py = y0; py < c.height; py++) {
        let a0 = -1, a1 = -1;
        for (let px = 0; px < c.width; px++) if (op(px, py)) { if (a0 < 0) a0 = px; a1 = px; }
        const wRow = a0 < 0 ? 0 : a1 - a0 + 1;
        if (py - y0 > 6 && wRow < maxW * 0.28) break;
        if (wRow > maxW) maxW = wRow;
        if (a0 >= 0) { minX = Math.min(minX, a0); maxX = Math.max(maxX, a1); }
        y1 = py;
      }
      const hw = Math.max(4, maxX - minX + 1);
      const side = Math.min(c.height - y0, Math.max(y1 - y0 + 1, Math.round(hw * 0.9)) + Math.round(hw * 0.12));
      r = { x: minX / k, y: y0 / k, w: hw / k, h: side / k };
    } catch { /* холст «испачкан» — используем фото целиком */ }
  }
  heads.set(img, r);
  return r;
}

function stem(ctx: CanvasRenderingContext2D, x: number, y: number, g: Geo) {
  ctx.strokeStyle = "#4b6b43";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(g.cx + (x - g.cx) * 0.05, g.bindY);
  ctx.quadraticCurveTo((x + g.cx) / 2, (y + g.bindY) / 2 + 12, x, y);
  ctx.stroke();
}

/** Нарисованная головка — запасной вариант, пока у цветка нет фото. */
function paintedHead(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, seed: number) {
  const r = rng(seed);
  const layers = 4;
  for (let l = 0; l < layers; l++) {
    const petals = 7 - l;
    const rad = size * (0.5 - l * 0.1);
    for (let p = 0; p < petals; p++) {
      const a = (p / petals) * Math.PI * 2 + l * 0.6 + r() * 0.2;
      const px = x + Math.cos(a) * rad * 0.45, py = y + Math.sin(a) * rad * 0.38;
      const gr = ctx.createRadialGradient(px, py - rad * 0.2, rad * 0.05, px, py, rad * 0.7);
      gr.addColorStop(0, shade(color, 0.35));
      gr.addColorStop(0.7, shade(color, 0));
      gr.addColorStop(1, shade(color, -0.3));
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.ellipse(px, py, rad * 0.55, rad * 0.42, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const c = ctx.createRadialGradient(x, y, 0, x, y, size * 0.16);
  c.addColorStop(0, shade(color, -0.45));
  c.addColorStop(1, shade(color, -0.1, 0));
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.16, 0, Math.PI * 2);
  ctx.fill();
}

function ribbonBow(ctx: CanvasRenderingContext2D, x: number, y: number, rb: NonNullable<RenderRibbon>) {
  if (rb.img) {
    const w = 150, h = (w * rb.img.height) / rb.img.width;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 10;
    ctx.drawImage(rb.img, x - w / 2, y - h * 0.4, w, h);
    ctx.restore();
    return;
  }
  const satin = (x0: number, y0: number, x1: number, y1: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, shade(rb.color, -0.25));
    g.addColorStop(0.45, shade(rb.color, 0.25));
    g.addColorStop(0.55, shade(rb.color, 0.05));
    g.addColorStop(1, shade(rb.color, -0.3));
    return g;
  };
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  // концы ленты
  for (const s of [-1, 1]) {
    ctx.fillStyle = satin(x, y, x + s * 40, y + 90);
    ctx.beginPath();
    ctx.moveTo(x, y + 4);
    ctx.quadraticCurveTo(x + s * 18, y + 50, x + s * 30, y + 100);
    ctx.lineTo(x + s * 44, y + 92);
    ctx.lineTo(x + s * 46, y + 108);
    ctx.quadraticCurveTo(x + s * 32, y + 50, x + s * 8, y + 2);
    ctx.fill();
  }
  // петли
  for (const s of [-1, 1]) {
    ctx.fillStyle = satin(x, y - 24, x + s * 60, y + 24);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + s * 30, y - 40, x + s * 72, y - 24, x + s * 62, y + 6);
    ctx.bezierCurveTo(x + s * 54, y + 28, x + s * 22, y + 14, x, y);
    ctx.fill();
  }
  ctx.fillStyle = satin(x - 10, y - 10, x + 10, y + 10);
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 12, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderBouquet(ctx: CanvasRenderingContext2D, input: RenderInput) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  if (input.background) {
    ctx.fillStyle = input.background;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
  // мягкая тень на «столе»
  ctx.save();
  ctx.translate(CANVAS_W / 2, 690);
  ctx.scale(1, 0.12);
  const floor = ctx.createRadialGradient(0, 0, 0, 0, 0, 200);
  floor.addColorStop(0, "rgba(40,20,40,0.22)");
  floor.addColorStop(1, "rgba(40,20,40,0)");
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.arc(0, 0, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const list: { f: RenderFlower; seed: number }[] = [];
  input.flowers.forEach((f, fi) => {
    for (let i = 0; i < f.count; i++) list.push({ f, seed: fi * 997 + i * 31 + 1 });
  });
  // перемешиваем сорта детерминированно, чтобы букет выглядел живым
  const shuffleR = rng(list.length * 13 + 5);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(shuffleR() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const drawn = list.slice(0, MAX_DRAWN);
  const g = geometry(drawn.length);

  const wrapper = drawn.length ? input.wrapper : null;
  if (wrapper) backLayer(ctx, g, wrapper, input.doubleLayer);

  // нижняя часть стеблей под обёрткой (видна у прозрачной и без обёртки)
  if (drawn.length) {
  ctx.save();
  ctx.strokeStyle = "#4b6b43";
  ctx.lineCap = "round";
  for (let i = 0; i < Math.min(14, Math.max(4, drawn.length)); i++) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    const off = (i - 6) * 2.2;
    ctx.moveTo(g.cx + off * 1.4, g.bindY - 30);
    ctx.lineTo(g.cx + off * 0.9, 680 + (i % 3) * 4);
    ctx.stroke();
  }
  ctx.restore();
  }

  if (drawn.length) greenery(ctx, g, drawn.length);

  const heads = headPositions(drawn.length, g, 42);
  const order = heads.map((h, i) => ({ h, i })).sort((a, b) => a.h.depth - b.h.depth);
  const baseSize = Math.max(64, Math.min(170, (g.rx * 2.9) / Math.sqrt(Math.max(1, drawn.length))));

  for (const { h, i } of order) {
    const { f, seed } = drawn[i];
    const far = (g.cy + g.ry - h.y) / (g.ry * 2); // 0 — передний ряд, 1 — задний
    const size = baseSize * (1 - far * 0.18) * (0.92 + rng(seed)() * 0.16);
    const dim = 1 - far * 0.14;
    ctx.save();
    ctx.shadowColor = "rgba(30,10,25,0.28)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.filter = `brightness(${dim.toFixed(3)})`;
    if (f.img && f.img.complete && f.img.naturalWidth) {
      // из фото со стеблем берём только головку, стебель дорисовываем
      const r = headRect(f.img);
      stem(ctx, h.x, h.y, g);
      const w = size * 1.2, hh = (w * r.h) / r.w;
      ctx.translate(h.x, h.y);
      ctx.rotate((rng(seed + 3)() - 0.5) * 0.5);
      ctx.drawImage(f.img, r.x, r.y, r.w, r.h, -w / 2, -hh / 2, w, hh);
    } else {
      stem(ctx, h.x, h.y, g);
      paintedHead(ctx, h.x, h.y, size, f.color, seed);
    }
    ctx.restore();
  }

  if (wrapper) frontLayer(ctx, g, wrapper);
  if (input.ribbon && drawn.length) ribbonBow(ctx, g.cx, g.bindY - 6, input.ribbon);

  if (!drawn.length) {
    ctx.fillStyle = input.text?.color ?? "#76574f";
    ctx.font = "600 20px 'Nunito Variable', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(input.text?.empty ?? "Добавьте цветы — букет появится здесь", CANVAS_W / 2, 230);
  }
  if (list.length > MAX_DRAWN) {
    ctx.fillStyle = "rgba(58,30,27,0.72)";
    ctx.font = "600 15px 'Nunito Variable', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(input.text?.tooMany(MAX_DRAWN, list.length) ?? `На картинке ${MAX_DRAWN} из ${list.length} цветов`, CANVAS_W / 2, 712);
  }
}

const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImage(url: string): Promise<HTMLImageElement | null> {
  let p = imgCache.get(url);
  if (!p) {
    p = new Promise((res) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = url;
    });
    imgCache.set(url, p);
  }
  return p;
}


/** Рендер состава вне экрана — для превью в корзине и заказе. */
export async function snapshotComposition(c: Composition, items: CatalogItem[], width = 360): Promise<string> {
  const byId = new Map(items.map((i) => [i.id, i]));
  const img = async (i?: CatalogItem) => (i?.photo?.url ? loadImage(i.photo.url) : null);
  const w = c.wrapperId ? byId.get(c.wrapperId) : undefined;
  const r = c.ribbonId ? byId.get(c.ribbonId) : undefined;
  const flowers = await Promise.all(
    Object.entries(c.flowers).filter(([id, n]) => n > 0 && byId.has(id)).map(async ([id, count]) => {
      const it = byId.get(id)!;
      return { id, color: it.color, count, img: await img(it) };
    }),
  );
  const big = document.createElement("canvas");
  big.width = CANVAS_W; big.height = CANVAS_H;
  const ctx = big.getContext("2d")!;
  renderBouquet(ctx, {
    flowers,
    wrapper: w ? { color: w.color, transparent: w.isStandard, img: w.isStandard ? null : await img(w) } : null,
    ribbon: r ? { color: r.color, img: await img(r) } : null,
    doubleLayer: c.doubleLayer,
  });
  return toPreview(big, width);
}

export function toPreview(src: HTMLCanvasElement, width = 360) {
  const out = document.createElement("canvas");
  out.width = width; out.height = Math.round((width * CANVAS_H) / CANVAS_W);
  const x = out.getContext("2d")!;
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, out.width, out.height);
  x.drawImage(src, 0, 0, out.width, out.height);
  return out.toDataURL("image/webp", 0.82);
}
