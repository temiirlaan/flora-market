/* Аксессуары на canvas: воздушные шары и мягкие игрушки. */
import { type Ctx, fitText, isLight, ready, rng, shade, subjectRect } from "./draw";

export type RenderBalloon = { shape: string; finish: string; color: string; text?: string; img?: HTMLImageElement | null };
export type RenderToy = { color: string; img?: HTMLImageElement | null };

function balloonPath(ctx: Ctx, shape: string, r: number) {
  ctx.beginPath();
  if (shape === "heart") {
    ctx.moveTo(0, r * 1.02);
    ctx.bezierCurveTo(-r * 0.45, r * 0.62, -r * 1.12, r * 0.12, -r * 1.02, -r * 0.42);
    ctx.bezierCurveTo(-r * 0.92, -r * 1.02, -r * 0.2, -r * 1.08, 0, -r * 0.55);
    ctx.bezierCurveTo(r * 0.2, -r * 1.08, r * 0.92, -r * 1.02, r * 1.02, -r * 0.42);
    ctx.bezierCurveTo(r * 1.12, r * 0.12, r * 0.45, r * 0.62, 0, r * 1.02);
  } else if (shape === "star") {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.62 : r * 1.12;
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
    // скруглённые лучи: ведём кривую через середины сторон
    const mid = (i: number) => [(pts[i % 10][0] + pts[(i + 1) % 10][0]) / 2, (pts[i % 10][1] + pts[(i + 1) % 10][1]) / 2];
    ctx.moveTo(mid(9)[0], mid(9)[1]);
    for (let i = 0; i < 10; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], mid(i)[0], mid(i)[1]);
  } else {
    ctx.moveTo(0, r * 1.14);
    ctx.bezierCurveTo(-r * 0.62, r * 0.92, -r * 0.98, r * 0.35, -r * 0.98, -r * 0.1);
    ctx.bezierCurveTo(-r * 0.98, -r * 0.72, -r * 0.52, -r * 1.08, 0, -r * 1.08);
    ctx.bezierCurveTo(r * 0.52, -r * 1.08, r * 0.98, -r * 0.72, r * 0.98, -r * 0.1);
    ctx.bezierCurveTo(r * 0.98, r * 0.35, r * 0.62, r * 0.92, 0, r * 1.14);
  }
  ctx.closePath();
}

/** Насколько узелок ниже центра шара. */
const knot = (shape: string, r: number) => r * (shape === "heart" ? 1.02 : shape === "star" ? 0.66 : 1.14);

/** Шар с центром в (x, y) и радиусом r. */
export function drawBalloon(ctx: Ctx, b: RenderBalloon, x: number, y: number, r: number, seed: number) {
  ctx.save();
  ctx.translate(x, y);
  if (ready(b.img)) {
    const q = subjectRect(b.img), k = (r * 2.2) / Math.max(q.w, q.h);
    ctx.drawImage(b.img, q.x, q.y, q.w, q.h, (-q.w * k) / 2, (-q.h * k) / 2, q.w * k, q.h * k);
    ctx.restore();
    return;
  }
  const end = knot(b.shape, r);
  // узелок
  ctx.fillStyle = shade(b.color, -0.25);
  ctx.beginPath(); ctx.moveTo(0, end - 2); ctx.lineTo(-r * 0.09, end + r * 0.12); ctx.lineTo(r * 0.09, end + r * 0.12); ctx.fill();

  const confetti = b.finish === "confetti", chrome = b.finish === "chrome";
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.08, 0, 0, r * 1.25);
  if (confetti) {
    g.addColorStop(0, "rgba(255,255,255,0.42)"); g.addColorStop(0.7, "rgba(225,236,246,0.42)"); g.addColorStop(1, "rgba(170,190,210,0.6)");
  } else if (chrome) {
    g.addColorStop(0, shade(b.color, 0.75)); g.addColorStop(0.28, shade(b.color, 0.1)); g.addColorStop(0.5, shade(b.color, -0.38));
    g.addColorStop(0.72, shade(b.color, 0.22)); g.addColorStop(1, shade(b.color, -0.5));
  } else {
    g.addColorStop(0, shade(b.color, b.finish === "glossy" ? 0.42 : 0.2)); g.addColorStop(0.55, shade(b.color, 0)); g.addColorStop(1, shade(b.color, -0.26));
  }
  balloonPath(ctx, b.shape, r);
  ctx.fillStyle = g;
  ctx.fill();
  if (confetti) {
    ctx.save();
    ctx.clip();
    const q = rng(seed);
    const colors = [b.color, shade(b.color, 0.35), shade(b.color, -0.2), "#e7c25b"];
    for (let i = 0; i < 46; i++) {
      const a = q() * Math.PI * 2, d = Math.sqrt(q()) * r, s = r * (0.04 + q() * 0.06);
      ctx.fillStyle = colors[i % 4];
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d + r * 0.12, s, s * (0.5 + q() * 0.5), a, 0, 7); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(140,160,185,0.6)"; ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  if (b.finish !== "matte") {
    // блик
    ctx.fillStyle = `rgba(255,255,255,${chrome ? 0.8 : 0.62})`;
    ctx.beginPath(); ctx.ellipse(-r * 0.46, -r * 0.5, r * 0.11, r * 0.23, 0.65, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-r * 0.64, -r * 0.14, r * 0.045, r * 0.08, 0.3, 0, 7); ctx.fill();
  }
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
export function balloonSpots(n: number, width: number): BalloonSpot[] {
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
