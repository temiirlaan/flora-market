/*
  Рендер букета на canvas.
  Цветы — вырезанные фото магазина. Каждый цветок ставится стеблем в точку связки
  и поворачивается к своему месту в «куполе» букета, как в настоящем букете.
  Глубина: верхние (дальние) головки рисуются первыми, чуть меньше и темнее.
  Обёртка — два слоя (задний и передний), между ними зелень и цветы.
*/

import { flowerHead } from "./cutout";
import { readAlpha, ready, rng, shade, subjectRect } from "./draw";

export const CANVAS_W = 600;
export const CANVAS_H = 720;

export type RenderFlower = { id: string; color: string; count: number; img?: HTMLImageElement | null };
export type RenderWrapper = { color: string; transparent: boolean; img?: HTMLImageElement | null } | null;
export type RenderRibbon = { color: string; img?: HTMLImageElement | null } | null;
export type BouquetInput = {
  flowers: RenderFlower[];
  wrapper: RenderWrapper;
  ribbon: RenderRibbon;
  doubleLayer: boolean;
};

export const MAX_DRAWN = 90; // больше головок не видно глазу, а рисовать дорого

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

/** Верхний край букета с бумагой на холсте. */
export function bouquetTop(flowers: number) {
  const g = geometry(Math.min(flowers, MAX_DRAWN));
  return g.cy - g.ry - 40;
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
  // у маленьких букетов спираль даёт перекос вбок — возвращаем середину на место
  const dx = out.reduce((s, p) => s + p.x, 0) / n - g.cx;
  for (const p of out) p.x -= dx;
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
  const photo = ready(w.img) ? w.img : null;
  const g = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
  g.addColorStop(0, shade(w.color, 0.12 + tone));
  g.addColorStop(0.5, shade(w.color, tone));
  g.addColorStop(1, shade(w.color, -0.18 + tone));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (photo) {
    // фото магазина — это бумага, а не готовая форма: берём середину кадра и закрываем ею лист
    const q = subjectRect(photo), k = Math.max(box.w / q.w, box.h / q.h) / 0.8;
    const sw = box.w / k, sh = box.h / k;
    ctx.drawImage(photo, q.x + (q.w - sw) / 2, q.y + (q.h - sh) / 2, sw, sh, box.x, box.y, box.w, box.h);
    ctx.fillStyle = tone < 0 ? `rgba(30,15,20,${-tone * 1.4})` : `rgba(255,255,255,${tone})`;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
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

type Point = { x: number; y: number };

/**
 * Боковой лист: от точки связки к внешнему углу outer, по волнистому краю к inner и обратно вниз.
 * belly — через что проходит внешняя сторона: лист обнимает цветы, а не идёт к углу по прямой.
 */
function sideSheet(ctx: CanvasRenderingContext2D, w: NonNullable<RenderWrapper>, base: Point, outer: Point, inner: Point, belly: Point, tone: number, seed: number, shadow = false) {
  const side = Math.sign(outer.x - base.x), w0 = 16;
  // рисуем в осях самого листа, чтобы складки и блики шли вдоль него
  const angle = Math.atan2((outer.x + inner.x) / 2 - base.x, base.y - (outer.y + inner.y) / 2);
  const local = (p: Point): Point => {
    const dx = p.x - base.x, dy = p.y - base.y;
    return { x: dx * Math.cos(angle) + dy * Math.sin(angle), y: dy * Math.cos(angle) - dx * Math.sin(angle) };
  };
  const o = local(outer), n = local(inner), b = local(belly);
  const from = local({ x: base.x + side * w0, y: base.y }), to = local({ x: base.x - side * w0, y: base.y });
  const r = rng(seed), waves = Array.from({ length: 3 }, () => 12 + r() * 14);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(b.x, b.y, o.x, o.y);
    waves.forEach((h, i) => {
      const at = (t: number) => ({ x: o.x + (n.x - o.x) * t, y: o.y + (n.y - o.y) * t });
      const mid = at((i + 0.5) / waves.length), end = at((i + 1) / waves.length);
      ctx.quadraticCurveTo(mid.x, mid.y - h, end.x, end.y);
    });
    ctx.lineTo(to.x, to.y);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(base.x, base.y);
  ctx.rotate(angle);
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
  const xs = [o.x, n.x, b.x, from.x, to.x], top = Math.min(o.y, n.y) - 30;
  const x0 = Math.min(...xs) - 10;
  fillPaper(ctx, w, { x: x0, y: top, w: Math.max(...xs) + 10 - x0, h: 40 - top }, tone);
  ctx.restore();
}

/** Внешний угол передней бумаги: по нему выравниваются и задние листы. */
function collar(g: Geo, head: number) {
  const edge = g.cy + g.ry * 0.62;
  // одиночный цветок сидит в узком кульке, у букета крайние головки лежат на бумаге
  const half = Math.min(CANVAS_W / 2 - 40, g.rx * 0.97 + head * (g.rx < 100 ? 0.12 : 0.35));
  return { half, y: edge - Math.min(head, g.ry) * 0.35, edge };
}

function backLayer(ctx: CanvasRenderingContext2D, g: Geo, w: NonNullable<RenderWrapper>, double: boolean, head: number) {
  const { cx, cy, rx, ry, bindY } = g, c = collar(g, head), base = { x: cx, y: bindY };
  const pair = (half: number, y: number, top: number, tone: number, seed: number) => {
    for (const s of [-1, 1]) sideSheet(ctx, w, base, { x: cx + s * half, y }, { x: cx - s * rx * 0.2, y: top }, { x: cx + s * half * 0.92, y: c.y + 30 }, tone, seed + s);
  };
  if (double) pair(Math.min(CANVAS_W / 2 - 6, c.half + 26 + rx * 0.2), cy - ry * 0.55, cy - ry - 36, 0.12, 31);
  pair(c.half + 18, cy - ry * 0.75, cy - ry - 26, -0.09, 17);
  const len = bindY - (cy - ry - 25);
  sheet(ctx, w, cx, bindY, 0, len * 1.03, rx * 1.15, -0.16, 23);
}

/** Два листа внахлёст, как заворачивает флорист: края у цветов подняты, спереди бумага опускается углом. */
function frontLayer(ctx: CanvasRenderingContext2D, g: Geo, w: NonNullable<RenderWrapper>, head: number) {
  const { cx, rx, bindY } = g, c = collar(g, head);
  for (const s of [-1, 1]) {
    sideSheet(ctx, w, { x: cx, y: bindY + 6 }, { x: cx + s * c.half, y: c.y }, { x: cx - s * rx * 0.34, y: c.edge + 16 },
      { x: cx + s * c.half * 0.72, y: c.y + (bindY - c.y) * 0.42 }, s < 0 ? 0.02 : 0.06, s < 0 ? 5 : 7, true);
  }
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


type Head = { x: number; y: number; w: number; h: number; profile: boolean };
const heads = new WeakMap<HTMLImageElement, Head>();
/** Область головки цветка на вырезанном фото, в пикселях фото. */
function headRect(img: HTMLImageElement): Head {
  const cached = heads.get(img);
  if (cached) return cached;
  let r: Head = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight, profile: false };
  const a = readAlpha(img);
  const f = a && flowerHead(a.alpha, a.w, a.h);
  if (a && f) r = { x: f.x / a.k, y: f.y / a.k, w: f.w / a.k, h: f.h / a.k, profile: f.profile };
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

/** Рисует букет на холсте CANVAS_W × CANVAS_H. Фон, тень и подписи — в scene-render.ts. */
export function renderBouquet(ctx: CanvasRenderingContext2D, input: BouquetInput) {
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
  if (!drawn.length) return;
  const g = geometry(drawn.length);

  // в букете из 2–5 цветов головка не шире, чем помещается в бумагу
  const cap = drawn.length > 1 ? Math.min(170, g.rx * 1.2) : 170;
  const baseSize = Math.max(64, Math.min(cap, (g.rx * 2.9) / Math.sqrt(drawn.length)));
  const wrapper = input.wrapper;
  if (wrapper) backLayer(ctx, g, wrapper, input.doubleLayer, baseSize);

  // нижняя часть стеблей под обёрткой (видна у прозрачной и без обёртки)
  ctx.save();
  ctx.strokeStyle = "#4b6b43";
  ctx.lineCap = "round";
  const stems = Math.min(14, Math.max(3, drawn.length));
  for (let i = 0; i < stems; i++) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    const off = (i - (stems - 1) / 2) * 2.2;
    ctx.moveTo(g.cx + off * 1.4, g.bindY - 30);
    ctx.lineTo(g.cx + off * 0.9, 680 + (i % 3) * 4);
    ctx.stroke();
  }
  ctx.restore();

  greenery(ctx, g, drawn.length);

  const heads = headPositions(drawn.length, g, 42);
  if (wrapper) {
    // крайние цветы не должны свисать мимо бумаги: чем дальше от середины, тем выше их нижний предел
    const edge = g.cy + g.ry * 0.62;
    for (const h of heads) {
      const side = Math.min(1, Math.abs(h.x - g.cx) / g.rx);
      h.y = Math.min(h.y, edge + baseSize * (0.3 - 0.75 * side));
      h.depth = h.y;
    }
  }
  const order = heads.map((h, i) => ({ h, i })).sort((a, b) => a.h.depth - b.h.depth);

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
    if (ready(f.img)) {
      // из фото со стеблем берём только головку, стебель дорисовываем
      const r = headRect(f.img);
      stem(ctx, h.x, h.y, g);
      // одинаковая площадь головки у широких и вытянутых цветов
      const w = size * 1.2 * Math.sqrt(r.w / r.h), hh = (w * r.h) / r.w;
      const tilt = rng(seed + 3)() - 0.5;
      ctx.translate(h.x, h.y);
      // снятые сбоку смотрят туда же, куда растёт стебель; снятые сверху можно повернуть свободно
      ctx.rotate(r.profile ? Math.atan2(h.x - g.cx, g.bindY - h.y) + tilt * 0.16 : tilt * 0.5);
      ctx.drawImage(f.img, r.x, r.y, r.w, r.h, -w / 2, -hh / 2, w, hh);
    } else {
      stem(ctx, h.x, h.y, g);
      paintedHead(ctx, h.x, h.y, size, f.color, seed);
    }
    ctx.restore();
  }

  if (wrapper) frontLayer(ctx, g, wrapper, baseSize);
  if (input.ribbon) ribbonBow(ctx, g.cx, g.bindY - 6, input.ribbon);
}
