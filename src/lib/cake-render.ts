/*
  Рендер торта на canvas. Вид спереди и немного сверху.
  Ярус — контур (круг или квадрат), вытянутый вверх. Справа вырезан кусок до самой оси,
  поэтому у всех ярусов сразу видно коржи и начинку на срезе.
*/
import { type Ctx, fitText, ready, rng, shade, subjectRect } from "./draw";

export type RenderTier = { size: number; shape: string; sponge: string; filling: string | null; coating: { color: string; finish: string } | null };
export type RenderDecor = { shape: string; color: string; img?: HTMLImageElement | null };
export type RenderBox = { shape: string; color: string };
export type CakeInput = { tiers: RenderTier[]; decor: RenderDecor[]; box: RenderBox | null; inscription: string; cut: boolean };
/** Место для торта: середина, уровень стола и предельные размеры вместе с упаковкой. */
export type CakeArea = { cx: number; floor: number; maxW: number; maxH: number };

const TILT = 0.3; // насколько сплюснут круг: взгляд немного сверху
const TIER_CM = 10; // высота яруса
const CUT: [number, number] = [0.2, 1.36]; // углы выреза: 0 — вправо, π/2 — на зрителя
const STEPS = 96;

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

function poly(ctx: Ctx, pts: P[]) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

type Tier = RenderTier & { r: number; h: number; bottom: number; top: number };

/** Полосы коржей и начинки снизу вверх: [от, до, начинка ли], доли высоты. */
const BANDS: [number, number, boolean][] = [[0, 0.27, false], [0.27, 0.365, true], [0.365, 0.635, false], [0.635, 0.73, true], [0.73, 1, false]];

function cutFace(ctx: Ctx, t: Tier, cx: number, seed: number) {
  const edge = at(t.shape, CUT[0], t.r, cx, 0);
  const pt = (u: number, v: number): P => ({ x: cx + (edge.x - cx) * u, y: t.bottom + edge.y * u - t.h * v });
  const quad = (u0: number, u1: number, v0: number, v1: number) => poly(ctx, [pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)]);
  const r = rng(seed);
  for (const [v0, v1, fill] of BANDS) {
    const color = fill && t.filling ? t.filling : t.sponge;
    quad(0, 1, v0, v1 + 0.004);
    ctx.fillStyle = shade(color, fill ? -0.02 : -0.06);
    ctx.fill();
    if (fill) continue;
    // поры бисквита
    for (let i = 0; i < t.r * 0.7; i++) {
      const p = pt(r() * 0.96, v0 + (v1 - v0) * (0.1 + r() * 0.8));
      ctx.fillStyle = shade(t.sponge, r() > 0.5 ? -0.24 : 0.22, 0.55);
      ctx.fillRect(p.x, p.y, 1 + r() * 1.8, 1 + r() * 1.2);
    }
  }
  if (t.coating) {
    const c = shade(t.coating.color, -0.08);
    quad(0, 1, 0.965, 1); ctx.fillStyle = c; ctx.fill();
    quad(1 - 3.5 / t.r, 1, 0, 1); ctx.fillStyle = c; ctx.fill();
  }
  // тень в глубине выреза
  const g = ctx.createLinearGradient(cx, 0, edge.x, 0);
  g.addColorStop(0, "rgba(50,20,10,0.32)");
  g.addColorStop(0.45, "rgba(50,20,10,0)");
  quad(0, 1, 0, 1);
  ctx.fillStyle = g;
  ctx.fill();
}

function tierBody(ctx: Ctx, t: Tier, cx: number, cut: boolean, seed: number) {
  if (cut) cutFace(ctx, t, cx, seed);
  const r = rng(seed + 5);
  const bare = !t.coating || t.coating.finish === "naked";
  const finish = t.coating?.finish ?? "naked";
  // плавная неровность крема: у каждой полосы своя волна
  const waves = Array.from({ length: 7 }, () => [r() * 6, 3 + r() * 4, r() * 6, 9 + r() * 5]);
  const rough = (k: number, a: number) => { const [p, f, q, g] = waves[k]; return 0.5 + 0.3 * Math.sin(a * f + p) + 0.2 * Math.sin(a * g + q); };
  const [start, end] = frontRange(t.shape);
  // видимая сторона, справа налево
  for (let i = 0; i < STEPS; i++) {
    const a0 = start + (i / STEPS) * (end - start), a1 = start + ((i + 1) / STEPS) * (end - start), mid = (a0 + a1) / 2;
    if (cut && mid > CUT[0] && mid < CUT[1]) continue;
    const p0 = at(t.shape, a0, t.r, cx, 0), p1 = at(t.shape, a1, t.r, cx, 0);
    // нормаль к стенке — по ней считаем свет слева-спереди
    const nx = (p0.y - p1.y) / TILT, ny = p0.x - p1.x, len = Math.hypot(nx, ny) || 1;
    const light = Math.max(0, (nx / len) * 0.55 * -1 + (ny / len) * 0.8);
    const tone = -0.34 + light * 0.4;
    const strip = (v0: number, v1: number, style: string) => {
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.moveTo(p0.x + 0.6, t.bottom + p0.y - t.h * v0);
      ctx.lineTo(p1.x - 0.6, t.bottom + p1.y - t.h * v0);
      ctx.lineTo(p1.x - 0.6, t.bottom + p1.y - t.h * v1);
      ctx.lineTo(p0.x + 0.6, t.bottom + p0.y - t.h * v1);
      ctx.fill();
    };
    if (bare) {
      for (const [v0, v1, fill] of BANDS) strip(v0, v1 + 0.004, shade(fill && t.filling ? t.filling : t.sponge, tone));
      // тонкий слой крема, сквозь который видны коржи
      if (t.coating) for (let k = 0; k < 7; k++) strip(k / 7, (k + 1) / 7 + 0.004, shade(t.coating.color, tone, 0.3 + 0.5 * rough(k, mid)));
    } else strip(0, 1, shade(t.coating!.color, tone));
    if (finish === "texture") for (let k = 0; k < 7; k++) {
      const v = k / 7 + 0.02 * Math.sin(i * 0.3 + k * 2);
      strip(Math.max(0, v), Math.max(0, v) + 0.05, `rgba(60,30,20,${0.05 + 0.05 * rough(k, mid)})`);
      strip(Math.max(0, v) + 0.05, Math.max(0, v) + 0.1, `rgba(255,255,255,${0.12 + 0.16 * rough(k, mid)})`);
    }
    if (finish === "glaze") {
      const shine = Math.max(0, 1 - Math.abs(mid - 2.25) / 0.16) * 0.75 + Math.max(0, 1 - Math.abs(mid - 1.85) / 0.07) * 0.3;
      if (shine > 0) strip(0.12, 0.93, `rgba(255,255,255,${shine})`);
    }
  }
  // верх
  const top: P[] = cut ? [{ x: cx, y: t.top }] : [];
  for (let i = 0; i <= STEPS * 2; i++) {
    const a = cut ? CUT[1] + (i / (STEPS * 2)) * (Math.PI * 2 - (CUT[1] - CUT[0])) : (i / (STEPS * 2)) * Math.PI * 2;
    top.push(at(t.shape, a, t.r, cx, t.top));
  }
  poly(ctx, top);
  const topColor = t.coating?.color ?? t.sponge;
  const g = ctx.createLinearGradient(cx - t.r, t.top - t.r * TILT, cx + t.r, t.top + t.r * TILT);
  g.addColorStop(0, shade(topColor, finish === "glaze" ? 0.45 : 0.26));
  g.addColorStop(1, shade(topColor, finish === "glaze" ? -0.12 : -0.02));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = shade(topColor, 0.4, 0.8);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  return top;
}

function drips(ctx: Ctx, t: Tier, cx: number, top: P[], color: string, cut: boolean, seed: number) {
  const r = rng(seed);
  poly(ctx, top);
  const g = ctx.createLinearGradient(cx - t.r, 0, cx + t.r, 0);
  g.addColorStop(0, shade(color, 0.22));
  g.addColorStop(0.35, shade(color, 0.05));
  g.addColorStop(1, shade(color, -0.22));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = g;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, t.r * 0.045);
  ctx.stroke();
  const n = 17, [start, end] = frontRange(t.shape);
  for (let i = 0; i < n; i++) {
    const a = start + 0.12 + (i / (n - 1)) * (end - start - 0.24);
    if (cut && a > CUT[0] - 0.08 && a < CUT[1] + 0.08) { r(); continue; }
    const p = at(t.shape, a, t.r, cx, t.top);
    const w = t.r * (0.07 + r() * 0.035) * (0.55 + 0.45 * Math.max(0, Math.sin(a)));
    const len = t.h * (0.16 + r() * 0.42);
    ctx.lineWidth = w * 2;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + len); ctx.stroke();
    ctx.save();
    ctx.lineWidth = Math.max(1, w * 0.4);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.4, p.y + len * 0.3); ctx.lineTo(p.x - w * 0.4, p.y + len); ctx.stroke();
    ctx.restore();
  }
}

const ball = (ctx: Ctx, x: number, y: number, r: number, color: string, ry = r) => {
  const g = ctx.createRadialGradient(x - r * 0.35, y - ry * 0.4, r * 0.05, x, y, r * 1.05);
  g.addColorStop(0, shade(color, 0.6));
  g.addColorStop(0.35, shade(color, 0.08));
  g.addColorStop(1, shade(color, -0.32));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); ctx.fill();
};

/** Одно украшение: стоит точкой опоры в (x, y), s — ширина. */
export function decorPiece(ctx: Ctx, d: RenderDecor, x: number, y: number, s: number, seed: number) {
  const r = rng(seed);
  ctx.save();
  if (ready(d.img)) {
    const q = subjectRect(d.img), w = s * 1.15, h = (w * q.h) / q.w;
    ctx.drawImage(d.img, q.x, q.y, q.w, q.h, x - w / 2, y - h * 0.86, w, h);
    ctx.restore();
    return;
  }
  switch (d.shape) {
    case "berries": {
      // ягода: то клубника основного цвета, то голубика
      if (r() < 0.62) {
        const h = s * 1.05, top = y - h * 0.92;
        const g = ctx.createRadialGradient(x - s * 0.18, top + h * 0.25, 1, x, top + h * 0.45, s * 0.75);
        g.addColorStop(0, shade(d.color, 0.38)); g.addColorStop(0.5, shade(d.color, 0)); g.addColorStop(1, shade(d.color, -0.35));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x - s * 0.62, y - h * 0.4, x - s * 0.55, top, x, top + h * 0.06);
        ctx.bezierCurveTo(x + s * 0.55, top, x + s * 0.62, y - h * 0.4, x, y);
        ctx.fill();
        ctx.fillStyle = "rgba(255,233,170,0.9)";
        for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(x + ((i % 3) - 1) * s * 0.21, top + h * (0.26 + Math.floor(i / 3) * 0.19), s * 0.022, s * 0.04, 0, 0, 7); ctx.fill(); }
        ctx.fillStyle = "#5c8a3c";
        for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(x + i * s * 0.11, top + h * 0.05, s * 0.06, s * 0.15, i * 0.5, 0, 7); ctx.fill(); }
      } else {
        for (const [dx, dy] of [[-0.24, -0.24], [0.22, -0.22], [0, -0.52]]) {
          ball(ctx, x + dx * s, y + dy * s, s * 0.27, "#3f4f86");
          ctx.fillStyle = "rgba(20,24,56,0.55)";
          ctx.beginPath(); ctx.arc(x + dx * s, y + (dy - 0.07) * s, s * 0.06, 0, 7); ctx.fill();
        }
      }
      break;
    }
    case "macarons": {
      ctx.translate(x, y - s * 0.3);
      ctx.rotate((r() - 0.5) * 0.7);
      const half = (dy: number, k: number) => {
        const g = ctx.createLinearGradient(0, dy - s * 0.24, 0, dy + s * 0.18);
        g.addColorStop(0, shade(d.color, 0.32 + k)); g.addColorStop(1, shade(d.color, -0.16 + k));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.roundRect(-s * 0.5, dy - s * 0.15, s, s * 0.28, [s * 0.16, s * 0.16, s * 0.08, s * 0.08]); ctx.fill();
      };
      half(s * 0.17, -0.06);
      ctx.fillStyle = "#fff4e6";
      ctx.fillRect(-s * 0.44, -s * 0.03, s * 0.88, s * 0.12);
      half(-s * 0.12, 0);
      break;
    }
    case "roses": {
      const cy = y - s * 0.4;
      for (let l = 0; l < 4; l++) {
        const n = 6 - l, rad = s * (0.34 - l * 0.085);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + l * 0.7;
          ball(ctx, x + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.8, s * (0.2 - l * 0.028), d.color);
        }
      }
      ctx.strokeStyle = shade(d.color, -0.3, 0.7); ctx.lineWidth = Math.max(1, s * 0.035);
      ctx.beginPath(); ctx.arc(x, cy, s * 0.07, 0, 4.4); ctx.stroke();
      break;
    }
    case "meringue": {
      for (let l = 0; l < 4; l++) ball(ctx, x, y - s * (0.16 + l * 0.2), s * (0.46 - l * 0.105), d.color, s * (0.2 - l * 0.02));
      ctx.fillStyle = shade(d.color, 0.15);
      ctx.beginPath(); ctx.moveTo(x - s * 0.1, y - s * 0.82); ctx.quadraticCurveTo(x, y - s * 0.95, x + s * 0.05, y - s * 1.12); ctx.quadraticCurveTo(x + s * 0.09, y - s * 0.95, x + s * 0.1, y - s * 0.82); ctx.fill();
      break;
    }
    case "chocolate": {
      ctx.translate(x, y);
      ctx.rotate((r() - 0.5) * 0.6);
      const h = s * (1.1 + r() * 0.5), w = s * 0.62;
      const g = ctx.createLinearGradient(-w / 2, -h, w / 2, 0);
      g.addColorStop(0, shade(d.color, 0.35)); g.addColorStop(0.5, shade(d.color, 0)); g.addColorStop(1, shade(d.color, -0.3));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-w * 0.4, 0); ctx.lineTo(-w * 0.5, -h * 0.7); ctx.lineTo(w * 0.1, -h); ctx.lineTo(w * 0.5, -h * 0.55); ctx.lineTo(w * 0.35, 0); ctx.fill();
      break;
    }
    case "candles": {
      const h = s * 1.9, w = s * 0.2;
      const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
      g.addColorStop(0, shade(d.color, 0.3)); g.addColorStop(1, shade(d.color, -0.2));
      ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = w * 0.28;
      for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2, y - (h * i) / 6); ctx.lineTo(x + w / 2, y - (h * i) / 6 - w * 0.7); ctx.stroke(); }
      const f = ctx.createRadialGradient(x, y - h - s * 0.2, 0, x, y - h - s * 0.24, s * 0.5);
      f.addColorStop(0, "rgba(255,214,110,0.75)"); f.addColorStop(1, "rgba(255,190,80,0)");
      ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y - h - s * 0.24, s * 0.5, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffb52e";
      ctx.beginPath(); ctx.moveTo(x, y - h - s * 0.52); ctx.quadraticCurveTo(x + s * 0.17, y - h - s * 0.14, x, y - h - s * 0.03); ctx.quadraticCurveTo(x - s * 0.17, y - h - s * 0.14, x, y - h - s * 0.52); ctx.fill();
      break;
    }
    case "drip": {
      ctx.fillStyle = shade(d.color, 0);
      ctx.beginPath(); ctx.roundRect(x - s * 0.55, y - s, s * 1.1, s * 0.4, s * 0.12); ctx.fill();
      for (const [dx, l] of [[-0.36, 0.75], [0, 0.45], [0.34, 0.95]]) { ctx.beginPath(); ctx.roundRect(x + (dx - 0.11) * s, y - s * 0.8, s * 0.22, s * l * 0.85, s * 0.11); ctx.fill(); }
      break;
    }
    default: // жемчужинки
      ball(ctx, x, y - s * 0.4, s * 0.4, d.color);
  }
  ctx.restore();
}

/** Ширина украшения, см. */
const PIECE_CM: Record<string, number> = { berries: 3, macarons: 4.4, roses: 4.8, meringue: 3.6, chocolate: 3.8, candles: 2.6 };

type Piece = { x: number; y: number; s: number; d: RenderDecor; seed: number; back: boolean };

/** Раскладывает украшения по кругу на верхней площадке яруса, минуя вырез. */
function ring(t: Tier, inner: number, decor: RenderDecor[], cx: number, px: number, cut: boolean, seed: number): Piece[] {
  const kinds = decor.filter((d) => d.shape !== "drip" && d.shape !== "pearls" && !(inner && d.shape === "candles"));
  if (!kinds.length) return [];
  const width = t.r - inner;
  const sizes = kinds.map((d) => Math.min((PIECE_CM[d.shape] ?? 3.6) * px, inner ? width * 0.95 : t.r * 0.48));
  if (inner && width < px * 1.6) return []; // уступ слишком узкий
  const biggest = Math.max(...sizes);
  const radius = inner ? inner + width * 0.52 : t.r - biggest * 0.62;
  const from = cut ? CUT[1] + 0.16 : 0, span = cut ? Math.PI * 2 - (CUT[1] - CUT[0]) - 0.32 : Math.PI * 2;
  const n = Math.max(1, Math.min(26, Math.floor((radius * span * 0.82) / (biggest * 0.98))));
  const out: Piece[] = [];
  for (let i = 0; i < n; i++) {
    const a = from + (cut ? (n > 1 ? i / (n - 1) : 0.5) : i / n) * span;
    const k = i % kinds.length;
    const p = at(t.shape, a, radius, cx, t.top);
    out.push({ x: p.x, y: p.y + sizes[k] * 0.12, s: sizes[k], d: kinds[k], seed: seed + i * 37, back: Math.sin(a) < 0 });
  }
  return out.sort((a, b) => a.y - b.y);
}

function plaque(ctx: Ctx, text: string, cx: number, y: number, r: number, height: number) {
  const w = Math.max(90, Math.min(r * 2, 230)), h = height * 0.62;
  const top = y - height;
  ctx.save();
  ctx.strokeStyle = "#c9a24a"; ctx.lineWidth = 3;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * w * 0.28, top + h * 0.8); ctx.lineTo(cx + s * w * 0.28, y); ctx.stroke(); }
  ctx.shadowColor = "rgba(60,30,20,0.25)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#fffaf2";
  ctx.beginPath(); ctx.roundRect(cx - w / 2, top, w, h, h * 0.35); ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "#c9a24a"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#8a5a12";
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
  const { cx } = area;
  const widest = Math.max(...input.tiers.map((t) => t.size));
  const inscription = input.inscription.trim();
  const tall = input.decor.some((d) => d.shape === "candles") ? 6 : input.decor.length ? 3.5 : 0;
  const above = Math.max(tall, inscription ? 8.5 : 0); // место над тортом, см
  const pad = input.box ? 1.32 : 1.16; // запас по ширине на упаковку или подложку
  const cmH = input.tiers.length * TIER_CM + widest * TILT * 0.95 + above + (input.box ? 4 : 1);
  const px = Math.min(area.maxW / (widest * pad), area.maxH / cmH, 16);
  const front = (widest / 2) * px * TILT; // насколько торт выступает к зрителю
  const lift = input.box ? (input.box.shape === "round" ? 0.115 * widest * pad * px : 20) : 8;
  let y = area.floor - front - lift;
  const base = y;
  const tiers: Tier[] = input.tiers.map((t) => {
    const h = TIER_CM * px;
    const out = { ...t, r: (t.size / 2) * px, h, bottom: y, top: y - h };
    y -= h;
    return out;
  });
  const topY = y;
  const geo: BoxGeo = {
    x0: cx - (widest * pad * px) / 2, x1: cx + (widest * pad * px) / 2, floor: area.floor,
    top: topY - Math.max(above * px, (tiers[tiers.length - 1].r) * TILT) - 1.6 * px,
  };

  if (input.box) boxBack(ctx, input.box, geo, cx);
  // подложка
  const br = (widest / 2) * px * 1.1;
  ctx.fillStyle = "rgba(60,30,20,0.16)";
  ctx.beginPath(); ctx.ellipse(cx, base + 7, br, br * TILT, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#fffdf9"; ctx.strokeStyle = "#d9c3a0"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, base + 3, br, br * TILT, 0, 0, 7); ctx.fill(); ctx.stroke();

  const drip = input.decor.find((d) => d.shape === "drip");
  const pearls = input.decor.find((d) => d.shape === "pearls");
  const put = (list: Piece[]) => { for (const p of list) decorPiece(ctx, p.d, p.x, p.y, p.s, p.seed); };

  const build = (i: number) => {
    const t = tiers[i], next = tiers[i + 1];
    const top = tierBody(ctx, t, cx, input.cut, 100 + i * 13);
    if (drip) drips(ctx, t, cx, top, drip.color, input.cut, 300 + i * 7);
    if (pearls) {
      const s = 1.1 * px, [start, end] = frontRange(t.shape);
      let last: P | null = null;
      for (let a = start; a <= end; a += 0.01) {
        if (input.cut && a > CUT[0] && a < CUT[1]) continue;
        const p = at(t.shape, a, t.r + s * 0.15, cx, t.bottom);
        // шаг меряем по самой стенке, без сплющивания, — тогда на углах бусины не слипаются
        if (last && Math.hypot(p.x - last.x, (p.y - last.y) / TILT) < s * 0.95) continue;
        last = p;
        ball(ctx, p.x, p.y - s * 0.35, s * 0.5, pearls.color);
      }
    }
    const pieces = ring(t, next?.r ?? 0, input.decor, cx, px, input.cut, 500 + i * 91);
    put(pieces.filter((p) => p.back));
    if (next) build(i + 1);
    else if (inscription) plaque(ctx, inscription, cx, t.top, t.r, 8.5 * px);
    put(pieces.filter((p) => !p.back));
  };
  build(0);
  if (input.box) boxFront(ctx, input.box, geo, cx);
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
