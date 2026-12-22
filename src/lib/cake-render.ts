/*
  Собирает торт на canvas из деталей, отрендеренных в 3D (cake-sprites.ts). Вид спереди и немного сверху.
  Справа вырезан кусок до самой оси, поэтому у всех ярусов сразу видно коржи и начинку на срезе.
*/
import { drawSprite, spriteFit, spriteFoot, type Paint, type Sprites } from "./cake-sprites";
import { type Ctx, fitText, mix, ready, rng, shade, subjectRect } from "./draw";

export type RenderTier = { size: number; shape: string; sponge: string; filling: string | null; coating: { color: string; finish: string } | null };
export type RenderDecor = { shape: string; color: string; img?: HTMLImageElement | null };
export type RenderBox = { shape: string; color: string };
export type CakeInput = { tiers: RenderTier[]; decor: RenderDecor[]; box: RenderBox | null; inscription: string; cut: boolean; sprites: Sprites };
/** Место для торта: середина, уровень стола и предельные размеры вместе с упаковкой. */
export type CakeArea = { cx: number; floor: number; maxW: number; maxH: number };

const TILT = 0.3; // насколько сплюснут круг: взгляд немного сверху
const TIER_CM = 10; // высота яруса
const CUT: [number, number] = [0.2, 1.36]; // углы выреза: 0 — вправо, π/2 — на зрителя
const SIZES = [12, 18, 24, 36]; // диаметры ярусов в scripts/cake-sprites.py

type P = { x: number; y: number };

/** Расстояние от оси до края яруса под углом a. */
function reach(shape: string, a: number, r: number) {
  if (shape !== "square") return r;
  const t = a - 0.35; // квадрат чуть повёрнут, чтобы был виден угол
  const c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
  return (r * 0.9) / Math.pow(c ** 9 + s ** 9, 1 / 9); // скруглённые углы
}
const at = (shape: string, a: number, r: number, cx: number, y: number): P => {
  const d = reach(shape, a, r);
  return { x: cx + Math.cos(a) * d, y: y + Math.sin(a) * d * TILT };
};

/** Углы, между которыми стенка повёрнута к зрителю. У круга это 0…π, у повёрнутого квадрата — чуть дальше. */
const ranges = new Map<string, [number, number]>();
function frontRange(shape: string): [number, number] {
  const known = ranges.get(shape);
  if (known) return known;
  const faces = (a: number) => at(shape, a, 1000, 0, 0).x > at(shape, a + 0.005, 1000, 0, 0).x;
  let a0 = Math.PI / 2, a1 = Math.PI / 2;
  while (a0 > -1 && faces(a0 - 0.005)) a0 -= 0.005;
  while (a1 < Math.PI + 1 && faces(a1)) a1 += 0.005;
  ranges.set(shape, [a0, a1]);
  return [a0, a1];
}

type Tier = RenderTier & { r: number; h: number; bottom: number; top: number; name: string; k: number };

/** Картинка яруса ближайшего диаметра и во сколько раз её увеличить. */
function tierSprite(t: RenderTier, cut: boolean) {
  const base = SIZES.reduce((a, b) => (Math.abs(Math.log(t.size / b)) < Math.abs(Math.log(t.size / a)) ? b : a));
  return { name: `${t.shape === "square" ? "square" : "round"}-${base}${cut ? "-cut" : ""}`, k: t.size / base, finish: t.coating?.finish ?? "naked" };
}

/** Украшение: варианты картинки, цвета и место на торте в сантиметрах. */
type Look = { sprites: string[]; cm: number; paint: (name: string, color: string) => Paint };
const LOOKS: Record<string, Look> = {
  berries: {
    sprites: ["strawberry-0", "blueberry-0", "strawberry-1", "raspberry-0", "strawberry-2", "blueberry-1", "raspberry-1"], cm: 2.7,
    paint: (n, c) => (n.startsWith("blue") ? ["#46568f"] : n.startsWith("rasp") ? [mix(c, -0.12)] : [c, "#5f9140", "#f0cf74"]),
  },
  macarons: { sprites: ["macaron-0", "macaron-1", "macaron-2"], cm: 4.4, paint: (_, c) => [c, "#fff3e2"] },
  roses: { sprites: ["rosette-0", "rosette-1", "rosette-2"], cm: 4, paint: (_, c) => [c] },
  meringue: { sprites: ["meringue-0", "meringue-1"], cm: 3.7, paint: (_, c) => [c] },
  chocolate: { sprites: ["chocolate-0", "chocolate-1", "chocolate-2"], cm: 3.4, paint: (_, c) => [c] },
  candles: { sprites: ["candle-0"], cm: 4.2, paint: (_, c) => [c, "#ffffff", "#2a211d"] },
  pearls: { sprites: ["pearl-0"], cm: 1.1, paint: (_, c) => [c] },
};
const look = (shape: string) => LOOKS[shape] ?? LOOKS.pearls;

/** Какие картинки нужны, чтобы нарисовать торт. */
export function cakeSprites(c: Omit<CakeInput, "sprites">): string[] {
  const names = new Set<string>(["plate"]);
  for (const t of c.tiers) {
    const s = tierSprite(t, c.cut);
    names.add(`tier-${s.name}-${s.finish}`);
    if (c.decor.some((d) => d.shape === "drip")) names.add(`drip-${s.name}`);
  }
  for (const d of c.decor) if (d.shape !== "drip") look(d.shape).sprites.forEach((n) => names.add(n));
  return [...names];
}

/** Мягкая тень-овал. */
function shadow(ctx: Ctx, x: number, y: number, rx: number, ry: number, a: number, core = 0.3) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, core, 0, 0, 1);
  g.addColorStop(0, `rgba(58,26,14,${a})`); g.addColorStop(0.5, `rgba(58,26,14,${a * 0.4})`); g.addColorStop(1, "rgba(58,26,14,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill();
  ctx.restore();
}

/** Одно украшение: стоит точкой опоры в (x, y), px — пикселей на сантиметр. */
function decorPiece(ctx: Ctx, sprites: Sprites, d: RenderDecor, x: number, y: number, px: number, index: number) {
  const l = look(d.shape), w = l.cm * px;
  if (ready(d.img)) {
    shadow(ctx, x + w * 0.06, y + w * 0.05, w * 0.56, w * 0.2, 0.5);
    const q = subjectRect(d.img), h = (w * q.h) / q.w;
    ctx.drawImage(d.img, q.x, q.y, q.w, q.h, x - w / 2, y - h * 0.9, w, h);
    return;
  }
  const name = l.sprites[index % l.sprites.length], foot = spriteFoot(name, px);
  if (d.shape !== "candles") shadow(ctx, x + foot.x + foot.w * 0.05, y + foot.y - foot.w * 0.1, foot.w * 0.56, foot.w * 0.19, 0.6);
  drawSprite(ctx, sprites, name, l.paint(name, d.color), x, y, px);
  if (d.shape === "candles") flame(ctx, x, y - 6.1 * px, px);
}

function flame(ctx: Ctx, x: number, y: number, px: number) {
  const h = 1.7 * px, w = 0.36 * px;
  ctx.save();
  const halo = ctx.createRadialGradient(x, y - h * 0.4, 0, x, y - h * 0.4, h * 1.7);
  halo.addColorStop(0, "rgba(255,205,110,0.5)"); halo.addColorStop(0.35, "rgba(255,190,90,0.16)"); halo.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y - h * 0.4, h * 1.7, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y - h);
  g.addColorStop(0, "rgba(96,130,220,0.55)"); g.addColorStop(0.2, "rgba(255,170,60,0.95)"); g.addColorStop(0.5, "#fff3c4"); g.addColorStop(1, "rgba(255,176,52,0.9)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.bezierCurveTo(x + w * 0.35, y - h * 0.62, x + w * 1.15, y - h * 0.3, x, y);
  ctx.bezierCurveTo(x - w * 1.15, y - h * 0.3, x - w * 0.35, y - h * 0.62, x, y - h);
  ctx.fill();
  ctx.restore();
}

/** Верхняя площадка яруса — чтобы тень ложилась только на неё. */
function topPath(ctx: Ctx, t: Tier, cx: number, cut: boolean) {
  ctx.beginPath();
  if (cut) ctx.moveTo(cx, t.top);
  for (let i = 0; i <= 120; i++) {
    const a = cut ? CUT[1] + (i / 120) * (Math.PI * 2 - (CUT[1] - CUT[0])) : (i / 120) * Math.PI * 2;
    const p = at(t.shape, a, t.r, cx, t.top);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}

type Piece = { x: number; y: number; px: number; d: RenderDecor; index: number; back: boolean };

/** Раскладывает украшения по кругу на верхней площадке яруса, минуя вырез. */
function ring(t: Tier, inner: number, decor: RenderDecor[], cx: number, px: number, cut: boolean, seed: number): Piece[] {
  const kinds = decor.filter((d) => d.shape !== "drip" && d.shape !== "pearls" && !(inner && d.shape === "candles"));
  if (!kinds.length) return [];
  const width = t.r - inner;
  if (inner && width < px * 1.6) return []; // уступ слишком узкий
  // на узком уступе и маленьком ярусе украшения мельче
  const scale = kinds.map((d) => Math.min(1, (inner ? width * 1.05 : t.r * 0.6) / (look(d.shape).cm * px)));
  const widths = kinds.map((d, i) => look(d.shape).cm * px * scale[i]);
  const biggest = Math.max(...widths), average = widths.reduce((x, w) => x + w, 0) / widths.length;
  const radius = inner ? inner + width * 0.52 : t.r - biggest * 0.6;
  const from = cut ? CUT[1] + 0.2 : 0, span = cut ? Math.PI * 2 - (CUT[1] - CUT[0]) - 0.4 : Math.PI * 2;
  const n = Math.max(1, Math.min(26, Math.floor((radius * span) / (average * 0.98))));
  const r = rng(seed), used = kinds.map(() => Math.floor(r() * 3));
  const out: Piece[] = [];
  for (let i = 0; i < n; i++) {
    const a = from + (cut ? (n > 1 ? i / (n - 1) : 0.5) : i / n) * span;
    const k = i % kinds.length;
    const p = at(t.shape, a, radius * (0.97 + r() * 0.06), cx, t.top);
    out.push({ x: p.x, y: p.y, px: px * scale[k] * (0.94 + r() * 0.12), d: kinds[k], index: used[k]++, back: Math.sin(a) < 0 });
  }
  return out.sort((a, b) => a.y - b.y);
}

/** Табличка из белого шоколада на золотых шпажках. */
function plaque(ctx: Ctx, text: string, cx: number, y: number, r: number, height: number, h: number) {
  const w = Math.max(90, Math.min(r * 2, 230));
  const top = y - height, x = cx - w / 2;
  const slab = (dx: number, dy: number) => { ctx.beginPath(); ctx.roundRect(x + dx, top + dy, w, h, h * 0.3); };
  const gold = ctx.createLinearGradient(x, top, x + w, top + h);
  gold.addColorStop(0, "#8f6420"); gold.addColorStop(0.35, "#c99a3f"); gold.addColorStop(0.55, "#8a5a12"); gold.addColorStop(1, "#b98630");
  ctx.save();
  for (const s of [-1, 1]) {
    const px = cx + s * w * 0.28, g = ctx.createLinearGradient(px - 2, 0, px + 2, 0);
    g.addColorStop(0, "#f0d488"); g.addColorStop(1, "#94691f");
    ctx.fillStyle = g; ctx.fillRect(px - 1.5, top + h * 0.8, 3, height - h * 0.8);
  }
  // толщина плитки и тень
  ctx.shadowColor = "rgba(60,30,20,0.35)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  slab(1.5, 3); ctx.fillStyle = "#d9c4a3"; ctx.fill();
  ctx.shadowColor = "transparent";
  const face = ctx.createLinearGradient(x, top, x + w * 0.5, top + h);
  face.addColorStop(0, "#fffdf8"); face.addColorStop(1, "#f6e9d3");
  slab(0, 0); ctx.fillStyle = face; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = gold;
  fitText(ctx, text, cx, top + h / 2 + 1, w - 20, h - 10, h * 0.5);
  ctx.restore();
}

type BoxGeo = { x0: number; x1: number; top: number; floor: number };

function boxBack(ctx: Ctx, b: RenderBox, g: BoxGeo, cx: number) {
  const w = g.x1 - g.x0;
  ctx.save();
  if (b.shape === "round") {
    // крышка прислонена сзади
    const r = w * 0.4;
    ctx.fillStyle = shade(b.color, -0.2);
    ctx.beginPath(); ctx.ellipse(g.x0 + r * 0.72 + 5, g.floor - r * 0.96, r * 0.95, r, -0.14, 0, 7); ctx.fill();
    ctx.fillStyle = shade(b.color, 0.06);
    ctx.beginPath(); ctx.ellipse(g.x0 + r * 0.72, g.floor - r * 0.96, r * 0.95, r, -0.14, 0, 7); ctx.fill();
    ctx.strokeStyle = shade(b.color, 0.35); ctx.lineWidth = 2; ctx.stroke();
  } else if (b.shape === "window") {
    const gr = ctx.createLinearGradient(g.x0, 0, g.x1, 0);
    gr.addColorStop(0, shade(b.color, -0.24)); gr.addColorStop(0.5, shade(b.color, -0.1)); gr.addColorStop(1, shade(b.color, -0.27));
    ctx.fillStyle = gr;
    ctx.fillRect(g.x0, g.top, w, g.floor - g.top);
  } else if (b.shape === "clear") {
    ctx.fillStyle = "rgba(214,232,244,0.28)";
    ctx.fillRect(g.x0 + 6, g.top, w - 12, g.floor - g.top);
  }
  // дно
  if (b.shape === "round") {
    ctx.fillStyle = shade(b.color, -0.25);
    ctx.beginPath(); ctx.ellipse(cx, g.floor - w * 0.1, w * 0.46, w * 0.46 * TILT, 0, 0, 7); ctx.fill();
  } else if (b.shape === "open") {
    ctx.fillStyle = shade(b.color, -0.12);
    ctx.beginPath(); ctx.moveTo(g.x0 + 24, g.floor - w * 0.26); ctx.lineTo(g.x1 - 24, g.floor - w * 0.26); ctx.lineTo(g.x1, g.floor); ctx.lineTo(g.x0, g.floor); ctx.fill();
  }
  ctx.restore();
}

function boxFront(ctx: Ctx, b: RenderBox, g: BoxGeo, cx: number) {
  const w = g.x1 - g.x0, h = g.floor - g.top;
  const cardboard = ctx.createLinearGradient(g.x0, g.top, g.x1, g.floor);
  cardboard.addColorStop(0, shade(b.color, 0.18)); cardboard.addColorStop(0.6, shade(b.color, 0)); cardboard.addColorStop(1, shade(b.color, -0.14));
  const glare = (x: number, gw: number, a: number, y0: number, y1: number) => {
    const gr = ctx.createLinearGradient(x - gw, 0, x + gw, 0);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gr; ctx.fillRect(x - gw, y0, gw * 2, y1 - y0);
  };
  ctx.save();
  if (b.shape === "window") {
    const m = 16;
    ctx.fillStyle = cardboard;
    ctx.beginPath();
    ctx.rect(g.x0, g.top, w, h);
    ctx.roundRect(g.x0 + m, g.top + m, w - m * 2, h - m * 2 - 6, 14);
    ctx.fill("evenodd");
    ctx.strokeStyle = shade(b.color, -0.3, 0.6); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(g.x0 + m, g.top + m, w - m * 2, h - m * 2 - 6, 14); ctx.stroke();
    // крышка сверху
    ctx.fillStyle = shade(b.color, 0.28);
    ctx.beginPath(); ctx.moveTo(g.x0, g.top); ctx.lineTo(g.x0 + 20, g.top - 20); ctx.lineTo(g.x1 - 20, g.top - 20); ctx.lineTo(g.x1, g.top); ctx.fill();
    glare(g.x0 + w * 0.2, 16, 0.28, g.top + m, g.floor - m - 6);
    glare(g.x0 + w * 0.29, 6, 0.22, g.top + m, g.floor - m - 6);
  } else if (b.shape === "clear") {
    glare(g.x0 + w * 0.14, 18, 0.5, g.top, g.floor);
    glare(g.x0 + w * 0.88, 9, 0.4, g.top, g.floor);
    ctx.strokeStyle = "rgba(130,160,180,0.5)"; ctx.lineWidth = 1.5;
    ctx.strokeRect(g.x0 + 6, g.top, w - 12, h);
    ctx.fillStyle = cardboard;
    ctx.beginPath(); ctx.roundRect(g.x0, g.top - 14, w, 24, 4); ctx.fill();
    ctx.beginPath(); ctx.roundRect(g.x0, g.floor - 16, w, 20, 4); ctx.fill();
  } else if (b.shape === "round") {
    // передняя стенка: низ торта спрятан за бортиком
    const rx = w * 0.46, ry = rx * TILT, y = g.floor - w * 0.1, wall = w * 0.15;
    ctx.fillStyle = cardboard;
    ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI); ctx.lineTo(cx - rx, y - wall);
    ctx.ellipse(cx, y - wall, rx, ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(b.color, 0.4); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cx, y - wall, rx, ry, 0, 0, Math.PI); ctx.stroke();
  } else {
    ctx.fillStyle = cardboard;
    ctx.beginPath(); ctx.roundRect(g.x0, g.floor - 20, w, 24, 4); ctx.fill();
  }
  ctx.restore();
}

/** Рисует торт, вписав его вместе с упаковкой в area. */
export function renderCake(ctx: Ctx, input: CakeInput, area: CakeArea) {
  if (!input.tiers.length) return;
  const { cx } = area, { sprites, cut } = input;
  const widest = Math.max(...input.tiers.map((t) => t.size));
  const inscription = input.inscription.trim();
  const tall = input.decor.some((d) => d.shape === "candles") ? 8.5 : input.decor.length ? 3.5 : 0;
  const sign = inscription ? (tall > 6 ? tall + 5.5 : 8.5) : 0; // табличка стоит выше огоньков свечей
  const above = Math.max(tall, sign); // место над тортом, см
  const pad = input.box ? 1.32 : 1.26; // запас по ширине на упаковку или блюдо
  const plans = input.tiers.map((t) => tierSprite(t, cut));
  const cmH = plans.reduce((a, p) => a + TIER_CM * p.k, 0) + widest * TILT * 0.95 + above + (input.box ? 4 : widest * 0.05 + 1);
  const px = Math.min(area.maxW / (widest * pad), area.maxH / cmH, 16);
  const plateR = (widest / 2) * 1.24 * px;
  const front = (input.box ? widest / 2 * px : plateR) * TILT; // насколько торт выступает к зрителю
  const lift = input.box ? (input.box.shape === "round" ? 0.115 * widest * pad * px : 20) : plateR * 0.07;
  let y = area.floor - front - lift;
  const base = y;
  const tiers: Tier[] = input.tiers.map((t, i) => {
    const h = TIER_CM * plans[i].k * px;
    const out = { ...t, r: (t.size / 2) * px, h, bottom: y, top: y - h, name: plans[i].name, k: plans[i].k };
    y -= h;
    return out;
  });
  const topY = y;
  const geo: BoxGeo = {
    x0: cx - (widest * pad * px) / 2, x1: cx + (widest * pad * px) / 2, floor: area.floor,
    top: topY - Math.max(above * px, (tiers[tiers.length - 1].r) * TILT) - 1.6 * px,
  };

  if (input.box) {
    boxBack(ctx, input.box, geo, cx);
    // тонкая подложка
    const br = (widest / 2) * px * 1.1;
    ctx.fillStyle = "rgba(60,30,20,0.16)";
    ctx.beginPath(); ctx.ellipse(cx, base + 7, br, br * TILT, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fbf7f1"; ctx.strokeStyle = "#d9c3a0"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(cx, base + 3, br, br * TILT, 0, 0, 7); ctx.fill(); ctx.stroke();
  } else {
    shadow(ctx, cx + plateR * 0.05, base + plateR * 0.09, plateR * 1.06, plateR * TILT * 1.12, 0.4, 0.7);
    drawSprite(ctx, sprites, "plate", ["#fffdf9", "#cda04a"], cx, base, plateR / 10);
  }
  shadow(ctx, cx + tiers[0].r * 0.05, base + 1, tiers[0].r * 1.14, tiers[0].r * TILT * 1.16, 0.42, 0.75);

  const drip = input.decor.find((d) => d.shape === "drip");
  const pearls = input.decor.find((d) => d.shape === "pearls");
  const put = (list: Piece[]) => { for (const p of list) decorPiece(ctx, sprites, p.d, p.x, p.y, p.px, p.index); };

  const build = (i: number) => {
    const t = tiers[i], next = tiers[i + 1];
    // без покрытия видны сами коржи
    drawSprite(ctx, sprites, `tier-${t.name}-${plans[i].finish}`, [t.coating?.color ?? mix(t.sponge, 0.12), t.sponge, t.filling ?? t.sponge], cx, t.bottom, px * t.k);
    if (drip) drawSprite(ctx, sprites, `drip-${t.name}`, [drip.color], cx, t.bottom, px * t.k);
    if (next) {
      ctx.save();
      topPath(ctx, t, cx, cut);
      ctx.clip();
      shadow(ctx, cx + next.r * 0.1, t.top + next.r * 0.02, next.r * 1.22, next.r * TILT * 1.26, 0.6, 0.72);
      ctx.restore();
    }
    if (pearls) {
      const cm = look("pearls").cm * px, [start, end] = frontRange(t.shape);
      let last: P | null = null;
      for (let a = start; a <= end; a += 0.01) {
        if (cut && a > CUT[0] && a < CUT[1]) continue;
        const p = at(t.shape, a, t.r + cm * 0.2, cx, t.bottom);
        // шаг меряем по самой стенке, без сплющивания, — тогда на углах бусины не слипаются
        if (last && Math.hypot(p.x - last.x, (p.y - last.y) / TILT) < cm * 0.97) continue;
        last = p;
        drawSprite(ctx, sprites, "pearl-0", [pearls.color], p.x, p.y, px);
      }
    }
    const pieces = ring(t, next?.r ?? 0, input.decor, cx, px, cut, 500 + i * 91);
    put(pieces.filter((p) => p.back));
    if (next) build(i + 1);
    else if (inscription) plaque(ctx, inscription, cx, t.top, t.r, sign * px, 5.3 * px);
    put(pieces.filter((p) => !p.back));
  };
  build(0);
  if (input.box) boxFront(ctx, input.box, geo, cx);
}

/** Картинки для значка украшения или покрытия в списке. */
export function iconSprites(kind: string, shape: string, finish: string): string[] {
  if (kind === "cake_coating") return [`tier-round-12-${finish}`];
  return shape === "drip" ? ["drip-round-12"] : [look(shape).sprites[0]];
}

/** Деталь посередине значка с небольшими полями. */
function centered(size: number, name: string, draw: (x: number, y: number, px: number) => void) {
  const m = size * 0.1, f = spriteFit(name, size - m * 2);
  draw(f.x + m, f.y + m, f.px);
}

export function decorIcon(ctx: Ctx, sprites: Sprites, d: RenderDecor, size: number) {
  if (d.shape === "pearls") {
    for (const [x, y] of [[0.5, 0.56], [0.3, 0.78], [0.7, 0.78]]) decorPiece(ctx, sprites, d, size * x, size * y, size * 0.34, 0);
  } else if (d.shape === "drip") centered(size, "drip-round-12", (x, y, px) => drawSprite(ctx, sprites, "drip-round-12", [d.color], x, y, px));
  // у свечи запас сверху на огонёк
  else if (d.shape === "candles") decorPiece(ctx, sprites, d, size / 2, size * 0.94, size * 0.105, 0);
  else centered(size, look(d.shape).sprites[0], (x, y, px) => decorPiece(ctx, sprites, d, x, y, px, 0));
}

export function coatingIcon(ctx: Ctx, sprites: Sprites, color: string, finish: string, size: number) {
  const name = `tier-round-12-${finish}`;
  centered(size, name, (x, y, px) => drawSprite(ctx, sprites, name, [color, "#e9c98f", "#fff6e6"], x, y, px));
}

/** Значок упаковки для списка. */
export function boxIcon(ctx: Ctx, b: RenderBox, size: number) {
  const g = { x0: size * 0.14, x1: size * 0.86, top: size * 0.3, floor: size * 0.86 };
  ctx.save();
  if (b.shape === "window") {
    ctx.fillStyle = shade(b.color, 0); ctx.fillRect(g.x0, g.top, g.x1 - g.x0, g.floor - g.top);
    ctx.fillStyle = shade(b.color, 0.35); ctx.beginPath(); ctx.moveTo(g.x0, g.top); ctx.lineTo(g.x0 + 6, g.top - 7); ctx.lineTo(g.x1 - 6, g.top - 7); ctx.lineTo(g.x1, g.top); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.beginPath(); ctx.roundRect(g.x0 + 6, g.top + 6, g.x1 - g.x0 - 12, g.floor - g.top - 12, 4); ctx.fill();
  } else if (b.shape === "clear") {
    ctx.fillStyle = "rgba(200,224,240,0.5)"; ctx.fillRect(g.x0 + 3, g.top, g.x1 - g.x0 - 6, g.floor - g.top);
    ctx.fillStyle = shade(b.color, 0); ctx.fillRect(g.x0, g.top - 4, g.x1 - g.x0, 8); ctx.fillRect(g.x0, g.floor - 6, g.x1 - g.x0, 8);
  } else if (b.shape === "round") {
    const cx = size / 2, rx = size * 0.36;
    ctx.fillStyle = shade(b.color, -0.1); ctx.beginPath(); ctx.ellipse(cx, size * 0.74, rx, rx * 0.32, 0, 0, Math.PI); ctx.ellipse(cx, size * 0.42, rx, rx * 0.32, 0, Math.PI, 0, true); ctx.fill();
    ctx.fillStyle = shade(b.color, 0.2); ctx.beginPath(); ctx.ellipse(cx, size * 0.4, rx * 1.05, rx * 0.36, 0, 0, 7); ctx.fill();
  } else {
    ctx.fillStyle = shade(b.color, 0.15); ctx.beginPath(); ctx.moveTo(g.x0 + 7, size * 0.5); ctx.lineTo(g.x1 - 7, size * 0.5); ctx.lineTo(g.x1, size * 0.7); ctx.lineTo(g.x0, size * 0.7); ctx.fill();
    ctx.fillStyle = shade(b.color, -0.1); ctx.fillRect(g.x0, size * 0.7, g.x1 - g.x0, size * 0.09);
  }
  ctx.restore();
}
