/* Аксессуары на canvas: воздушные шары и мягкие игрушки. */
import { drawSprite, type Sprites } from "./cake-sprites";
import { type Ctx, fitText, isLight, mix, ready, shade, subjectRect } from "./draw";

export type RenderBalloon = { shape: string; finish: string; color: string; text?: string; img?: HTMLImageElement | null };
export type RenderToy = { color: string; img?: HTMLImageElement | null };

const SHAPES = ["round", "heart", "star"], FINISHES = ["matte", "glossy", "chrome", "confetti"];
const known = (list: string[], v: string) => (list.includes(v) ? v : list[0]);
/** Картинка шара (scripts/cake-sprites.py): радиус 10 единиц, точка опоры — середина. */
export const balloonSprite = (b: Pick<RenderBalloon, "shape" | "finish">) => `balloon-${known(SHAPES, b.shape)}-${known(FINISHES, b.finish)}`;

/** Насколько узелок ниже центра шара. */
const knot = (shape: string, r: number) => r * (shape === "heart" ? 1.12 : shape === "star" ? 0.76 : 1.33);

/** Шар с центром в (x, y) и радиусом r. */
export function drawBalloon(ctx: Ctx, sprites: Sprites, b: RenderBalloon, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  if (ready(b.img)) {
    const q = subjectRect(b.img), k = (r * 2.2) / Math.max(q.w, q.h);
    ctx.drawImage(b.img, q.x, q.y, q.w, q.h, (-q.w * k) / 2, (-q.h * k) / 2, q.w * k, q.h * k);
    ctx.restore();
    return;
  }
  const confetti = b.finish === "confetti";
  // хром отражает и тёмное, поэтому берём цвет посветлее;
  // у прозрачного шара цвет продавца — у конфетти, сама плёнка почти бесцветная
  drawSprite(ctx, sprites, balloonSprite(b), confetti ? [mix(b.color, 0.75), b.color, "#e7c25b"] : [b.finish === "chrome" ? mix(b.color, 0.12) : b.color], 0, 0, r / 10);
  if (b.text) {
    const light = confetti || isLight(b.color);
    ctx.fillStyle = light ? "#6b2137" : "#ffffff";
    const box = b.shape === "star" ? [1.05, 0.7, 0.05] : b.shape === "heart" ? [1.4, 0.85, -0.12] : [1.45, 1.1, 0];
    fitText(ctx, b.text, 0, r * box[2], r * box[0], r * box[1], r * 0.42);
  }
  ctx.restore();
}

export type BalloonSpot = { x: number; y: number; r: number };

/** Места для шаров сверху холста: до пяти в один ряд, дальше — в два. */
export function balloonSpots(n: number, width: number, alone = false): BalloonSpot[] {
  if (n === 1 && alone) return [{ x: width / 2, y: 190, r: 110 }];
  if (n === 1) return [{ x: width * 0.2, y: 105, r: 66 }];
  const rows = n <= 5 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)];
  const widest = rows[0];
  const r = Math.min(62, ((width - 70) / widest) * 0.53, rows.length > 1 ? 50 : 62);
  return rows.flatMap((count, row) => Array.from({ length: count }, (_, i) => {
    const span = width - 2 * r - 44;
    // в двух одинаковых рядах сдвигаем шары в шахматном порядке, чтобы не закрывали друг друга
    const zigzag = rows.length > 1 && rows[0] === rows[1];
    const step = widest > 1 ? span / (widest - (zigzag ? 0.5 : 1)) : 0;
    const x = width / 2 + (i - (count - 1) / 2) * step + (zigzag ? (row ? step / 4 : -step / 4) : 0);
    const side = Math.abs(x - width / 2) / (width / 2);
    return { x, y: r * 1.2 + 14 + side * side * 60 + row * r * 1.65, r };
  }));
}

export function balloonStrings(ctx: Ctx, balloons: RenderBalloon[], spots: BalloonSpot[], to: { x: number; y: number }) {
  ctx.save();
  ctx.strokeStyle = "rgba(120,95,90,0.55)";
  ctx.lineWidth = 1.4;
  spots.forEach((s, i) => {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y + knot(balloons[i].shape, s.r));
    ctx.quadraticCurveTo(s.x + (to.x - s.x) * 0.15, s.y + (to.y - s.y) * 0.6, to.x, to.y);
    ctx.stroke();
  });
  ctx.restore();
}

/** Игрушка сидит на столе: (x, floor) — середина нижнего края, h — высота. */
export function drawToy(ctx: Ctx, t: RenderToy, x: number, floor: number, h: number) {
  ctx.save();
  // тень под игрушкой
  ctx.fillStyle = "rgba(50,25,30,0.18)";
  ctx.beginPath(); ctx.ellipse(x, floor - 2, h * 0.4, h * 0.05, 0, 0, 7); ctx.fill();
  if (ready(t.img)) {
    const q = subjectRect(t.img);
    const k = Math.min(h / q.h, (h * 1.05) / q.w);
    ctx.drawImage(t.img, q.x, q.y, q.w, q.h, x - (q.w * k) / 2, floor - q.h * k, q.w * k, q.h * k);
    ctx.restore();
    return;
  }
  // нарисованный мишка, пока у игрушки нет фото
  const blob = (dx: number, dy: number, rx: number, ry: number, k = 0) => {
    const cx = x + dx * h, cy = floor - dy * h;
    const g = ctx.createRadialGradient(cx - rx * h * 0.3, cy - ry * h * 0.35, 1, cx, cy, Math.max(rx, ry) * h * 1.1);
    g.addColorStop(0, shade(t.color, 0.3 + k)); g.addColorStop(1, shade(t.color, -0.2 + k));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * h, ry * h, 0, 0, 7); ctx.fill();
  };
  for (const s of [-1, 1]) { blob(s * 0.17, 0.88, 0.085, 0.085); blob(s * 0.27, 0.36, 0.09, 0.15); }
  blob(0, 0.3, 0.24, 0.28);
  blob(0, 0.28, 0.15, 0.18, 0.25);
  for (const s of [-1, 1]) { blob(s * 0.22, 0.1, 0.12, 0.1); blob(s * 0.24, 0.1, 0.065, 0.065, 0.3); }
  blob(0, 0.72, 0.23, 0.2);
  blob(0, 0.66, 0.1, 0.075, 0.35);
  ctx.fillStyle = "#3a1e1b";
  for (const [dx, dy, r] of [[-0.085, 0.755, 0.02], [0.085, 0.755, 0.02], [0, 0.69, 0.026]]) { ctx.beginPath(); ctx.arc(x + dx * h, floor - dy * h, r * h, 0, 7); ctx.fill(); }
  ctx.restore();
}
