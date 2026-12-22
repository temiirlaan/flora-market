// Разбор вырезанных фото по каналу прозрачности. Без зависимостей: нужен и серверу, и браузеру.

/**
 * Рамка самого предмета на вырезанном фото. Модель оставляет по кадру почти прозрачные
 * следы фона и отдельные точки: обычная обрезка принимает их за предмет, и он выходит мелким и сбоку.
 * Поэтому берём только плотные пиксели и отбрасываем пятна меньше 5% от самого крупного.
 */
export function subjectBox(alpha: Uint8Array, width: number, height: number) {
  const seen = new Uint8Array(alpha.length);
  const blobs: { area: number; x0: number; y0: number; x1: number; y1: number }[] = [];
  const stack: number[] = [];
  for (let i = 0; i < alpha.length; i++) {
    if (seen[i] || alpha[i] < 96) continue;
    const b = { area: 0, x0: width, y0: height, x1: 0, y1: 0 };
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % width, y = (p - x) / width;
      b.area++;
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
      b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      const near = [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, y > 0 ? p - width : -1, y < height - 1 ? p + width : -1];
      for (const q of near) if (q >= 0 && !seen[q] && alpha[q] >= 96) { seen[q] = 1; stack.push(q); }
    }
    blobs.push(b);
  }
  if (!blobs.length) return null;
  const biggest = Math.max(...blobs.map((b) => b.area));
  const main = blobs.filter((b) => b.area >= biggest * 0.05);
  const x0 = Math.min(...main.map((b) => b.x0)), y0 = Math.min(...main.map((b) => b.y0));
  const x1 = Math.max(...main.map((b) => b.x1)), y1 = Math.max(...main.map((b) => b.y1));
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

/**
 * Головка цветка на вырезанном фото. Идём вниз от верха, пока ширина не сузится до стебля.
 * profile — цветок снят сбоку, со стеблем: такой нельзя крутить как попало, у него есть верх и низ.
 */
export function flowerHead(alpha: Uint8Array, width: number, height: number) {
  const box = subjectBox(alpha, width, height);
  if (!box) return null;
  let x0 = width, x1 = 0, widest = 0, bottom = box.top, profile = false;
  for (let y = box.top; y < box.top + box.height; y++) {
    let a = -1, b = -1;
    for (let x = box.left; x < box.left + box.width; x++) if (alpha[y * width + x] >= 96) { if (a < 0) a = x; b = x; }
    const w = a < 0 ? 0 : b - a + 1;
    if (y - box.top > box.width * 0.05 && w < widest * 0.28) { profile = true; break; }
    widest = Math.max(widest, w);
    if (w) { x0 = Math.min(x0, a); x1 = Math.max(x1, b); }
    bottom = y;
  }
  return { x: x0, y: box.top, w: x1 - x0 + 1, h: bottom - box.top + 1, profile };
}
