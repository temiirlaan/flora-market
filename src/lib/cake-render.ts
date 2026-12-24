/*
  Собирает торт на canvas из деталей, отрендеренных в 3D (cake-sprites.ts). Вид спереди и немного сверху.
  Справа вырезан кусок до самой оси, поэтому у всех ярусов сразу видно коржи и начинку на срезе.
*/
import { drawSprite, spriteFit, spriteFoot, type Paint, type Sprites } from "./cake-sprites";
import { type Ctx, fitText, mix, ready, rng, subjectRect } from "./draw";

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
  if (c.box && c.tiers.length) {
    const { box } = measure(c);
    if (box) { names.add(box.back); if (box.front) names.add(box.front); }
  }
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

/** Одно украшение: стоит точкой опоры в (x, y), px — пикселей на сантиметр. on — площадка, дальше которой тень не падает. */
function decorPiece(ctx: Ctx, sprites: Sprites, d: RenderDecor, x: number, y: number, px: number, index: number, on?: () => void) {
  const shade = (...a: [number, number, number, number, number]) => {
    ctx.save();
    if (on) { on(); ctx.clip(); }
    shadow(ctx, ...a);
    ctx.restore();
  };
  const l = look(d.shape), w = l.cm * px;
  if (ready(d.img)) {
    shade(x + w * 0.06, y + w * 0.05, w * 0.56, w * 0.2, 0.5);
    const q = subjectRect(d.img), h = (w * q.h) / q.w;
    ctx.drawImage(d.img, q.x, q.y, q.w, q.h, x - w / 2, y - h * 0.9, w, h);
    return;
  }
  const name = l.sprites[index % l.sprites.length], foot = spriteFoot(name, px);
  if (d.shape !== "candles") shade(x + foot.x + foot.w * 0.05, y + foot.y - foot.w * 0.1, foot.w * 0.56, foot.w * 0.19, 0.6);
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
  const scale = kinds.map((d) => Math.min(1, (inner ? width * 0.95 : t.r * 0.6) / (look(d.shape).cm * px)));
  const widths = kinds.map((d, i) => look(d.shape).cm * px * scale[i]);
  const biggest = Math.max(...widths), average = widths.reduce((x, w) => x + w, 0) / widths.length;
  const radius = inner ? inner + width * 0.44 : t.r - biggest * 0.6;
  // у целого торта начинаем не с самого края: иначе передние украшения встают ровно перед задними
  const from = cut ? CUT[1] + 0.2 : 0.16, span = cut ? Math.PI * 2 - (CUT[1] - CUT[0]) - 0.4 : Math.PI * 2;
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

/*
  Коробка в картинках: ширина 10 единиц, точка опоры — середина дна. Высоты заданы в тех же единицах:
  below — насколько коробка выступает к зрителю ниже середины дна, raise — толщина дна под тортом,
  head — сколько места над тортом закрывает крышка, over — задний край крышки или вся откинутая крышка.
*/
const BOX_RATIOS = [0.55, 0.8, 1.15, 1.6, 2.3]; // высота к ширине, как в scripts/cake-sprites.py
const BOX_PAD = 1.32; // во сколько раз коробка шире торта
type BoxLook = { below: number; raise: number; head: number; over: number; tall: boolean };
const BOXES: Record<string, BoxLook> = {
  window: { below: 1.2, raise: 0.1, head: 2.8, over: 1.3, tall: true },
  clear: { below: 1.2, raise: 0.86, head: 2.3, over: 1.2, tall: true },
  round: { below: 1.5, raise: 0.12, head: 0, over: 0, tall: false },
  open: { below: 1.2, raise: 0.38, head: 0, over: 0, tall: false },
};
const ROUND_LID = 12; // откинутая крышка круглой коробки, единиц над серединой дна
const boxLook = (shape: string) => BOXES[shape] ?? BOXES.window;
const boxName = (shape: string) => (BOXES[shape] ? shape : "window");

/** Задняя и передняя половины коробки: торт рисуется между ними. */
function boxLayers(shape: string, ratio: number): { back: string; front: string | null; stretch: number } {
  const name = boxName(shape);
  if (name === "open") return { back: "box-open", front: null, stretch: 1 };
  if (name === "round") return { back: "box-round-back", front: "box-round-front", stretch: 1 };
  const near = BOX_RATIOS.reduce((a, b) => (Math.abs(Math.log(ratio / b)) < Math.abs(Math.log(ratio / a)) ? b : a));
  return { back: `box-${name}-${near}-back`, front: `box-${name}-${near}-front`, stretch: ratio / near };
}
const boxPaint = (b: RenderBox): Paint => [b.color, "#7fa9c2"]; // второй цвет — плёнка: голубоватая, чтобы стенки были видны на белом

/** Размеры торта, украшений и коробки в сантиметрах. */
function measure(c: Omit<CakeInput, "sprites">) {
  const widest = Math.max(...c.tiers.map((t) => t.size)), topR = c.tiers[c.tiers.length - 1].size / 2;
  const plans = c.tiers.map((t) => tierSprite(t, c.cut));
  const height = plans.reduce((a, p) => a + TIER_CM * p.k, 0);
  const inscription = c.inscription.trim();
  const tall = c.decor.some((d) => d.shape === "candles") ? 8.5 : c.decor.length ? 3.5 : 0;
  const sign = inscription ? (tall > 6 ? tall + 5.5 : 8.5) : 0; // табличка стоит выше огоньков свечей
  const above = Math.max(tall, sign); // место над тортом
  const room = Math.max(sign, tall + topR * TILT * 0.8, topR * TILT); // под крышкой: дальние украшения на картинке выше ближних
  const unit = (widest * BOX_PAD) / 10;
  const look = c.box && boxLook(c.box.shape);
  const box = c.box && look ? {
    ...look, unit,
    ...boxLayers(c.box.shape, (look.raise + look.head + (height + room) / unit) / 10),
  } : null;
  return { widest, plans, height, inscription, sign, above, room, box };
}

/** Рисует торт, вписав его вместе с упаковкой в area. */
export function renderCake(ctx: Ctx, input: CakeInput, area: CakeArea) {
  if (!input.tiers.length) return;
  const { cx } = area, { sprites, cut } = input;
  const { widest, plans, height, inscription, sign, above, room, box } = measure(input);
  const pad = box ? BOX_PAD : 1.26; // запас по ширине на упаковку или блюдо
  let cmH = height + widest * TILT * 0.95 + above + widest * 0.05 + 1;
  if (box) {
    cmH = height + room + (box.below + box.raise + box.head + box.over) * box.unit;
    if (box.back === "box-round-back") cmH = Math.max(cmH, (box.below + ROUND_LID) * box.unit);
  }
  const px = Math.min(area.maxW / (widest * pad), area.maxH / cmH, 16);
  const plateR = (widest / 2) * 1.24 * px;
  const unit = (box?.unit ?? 0) * px, boxY = area.floor - (box?.below ?? 0) * unit; // середина дна коробки
  let y = box ? boxY - box.raise * unit : area.floor - plateR * TILT - plateR * 0.07;
  const base = y;
  const tiers: Tier[] = input.tiers.map((t, i) => {
    const h = TIER_CM * plans[i].k * px;
    const out = { ...t, r: (t.size / 2) * px, h, bottom: y, top: y - h, name: plans[i].name, k: plans[i].k };
    y -= h;
    return out;
  });

  if (input.box && box) {
    shadow(ctx, cx + unit * 0.3, boxY + unit * 0.35, unit * 6.4, unit * 2, 0.4, 0.6);
    drawSprite(ctx, sprites, box.back, boxPaint(input.box), cx, boxY, unit, box.stretch);
    // тонкая подложка
    const br = (widest / 2) * px * 1.05;
    shadow(ctx, cx + br * 0.04, base + 4, br * 1.12, br * TILT * 1.16, 0.4, 0.8);
    ctx.fillStyle = "#fbf7f1"; ctx.strokeStyle = "#d9c3a0"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(cx, base + 2, br, br * TILT, 0, 0, 7); ctx.fill(); ctx.stroke();
  } else {
    shadow(ctx, cx + plateR * 0.05, base + plateR * 0.09, plateR * 1.06, plateR * TILT * 1.12, 0.4, 0.7);
    drawSprite(ctx, sprites, "plate", ["#fffdf9", "#cda04a"], cx, base, plateR / 10);
  }
  shadow(ctx, cx + tiers[0].r * 0.05, base + 1, tiers[0].r * 1.14, tiers[0].r * TILT * 1.16, 0.42, 0.75);

  const drip = input.decor.find((d) => d.shape === "drip");
  const pearls = input.decor.find((d) => d.shape === "pearls");
  const put = (list: Piece[], on: () => void) => { for (const p of list) decorPiece(ctx, sprites, p.d, p.x, p.y, p.px, p.index, on); };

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
      const beads: P[] = [];
      for (let a = start; a <= end; a += 0.01) {
        if (cut && a > CUT[0] && a < CUT[1]) continue;
        const p = at(t.shape, a, t.r + cm * 0.2, cx, t.bottom);
        // шаг меряем по самой стенке, без сплющивания, — тогда на углах бусины не слипаются
        if (last && Math.hypot(p.x - last.x, (p.y - last.y) / TILT) < cm * 0.97) continue;
        last = p;
        beads.push(p);
      }
      // справа от выреза у круглого яруса видна лишь полоска стенки: две-три бусины там смотрятся случайными
      const stray = (p: P) => cut && t.shape !== "square" && p.x > cx + t.r * 0.5;
      for (const p of beads) if (!stray(p)) drawSprite(ctx, sprites, "pearl-0", [pearls.color], p.x, p.y, px);
    }
    const pieces = ring(t, next?.r ?? 0, input.decor, cx, px, cut, 500 + i * 91);
    const top = () => topPath(ctx, t, cx, cut);
    put(pieces.filter((p) => p.back), top);
    if (next) build(i + 1);
    else if (inscription) plaque(ctx, inscription, cx, t.top, t.r, sign * px, 5.3 * px);
    put(pieces.filter((p) => !p.back), top);
  };
  build(0);
  if (input.box && box?.front) drawSprite(ctx, sprites, box.front, boxPaint(input.box), cx, boxY, unit, box.stretch);
}

/** Картинки для значка украшения или покрытия в списке. */
export function iconSprites(kind: string, shape: string, finish: string): string[] {
  if (kind === "cake_coating") return [`tier-round-12-${finish}`];
  if (kind === "cake_box") { const b = boxLayers(shape, 0.8); return b.front ? [b.back, b.front] : [b.back]; }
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

/** Значок упаковки для списка: пустая коробка. */
export function boxIcon(ctx: Ctx, sprites: Sprites, b: RenderBox, size: number) {
  const { back, front } = boxLayers(b.shape, 0.8);
  centered(size, back, (x, y, px) => {
    drawSprite(ctx, sprites, back, boxPaint(b), x, y, px);
    if (front) drawSprite(ctx, sprites, front, boxPaint(b), x, y, px);
  });
}
