import type { ItemKind, ItemOptions } from "./types";

/**
 * Что можно настроить у каждого вида товара. По этим спискам строится форма в кабинете,
 * проверяются данные на сервере и рисуется картинка в конструкторе.
 * Новая форма или материал: добавить строку сюда и рисунок. Шары и коробки рисуются в gift-render.ts и cake-render.ts,
 * ярусы и украшения торта рендерятся в 3D: scripts/cake-sprites.py.
 */
type Choice = Record<string, string>;
type Spec = { shape?: Choice; finish?: Choice; size?: { label: string; min: number; max: number; def: number }; text?: { label: string; max: number } };

export const ITEM_OPTIONS: Partial<Record<ItemKind, Spec>> = {
  cake_tier: {
    shape: { round: "Круглый", square: "Квадратный" },
    size: { label: "Диаметр, см", min: 8, max: 50, def: 20 },
  },
  cake_coating: {
    finish: { smooth: "Гладкий крем", texture: "Крем мазками", glaze: "Зеркальная глазурь", naked: "Полуголый торт" },
  },
  cake_decor: {
    shape: {
      berries: "Ягоды", macarons: "Макаронс", roses: "Кремовые розы", meringue: "Безе",
      pearls: "Жемчужинки", drip: "Подтёки", candles: "Свечи", chocolate: "Шоколад",
    },
  },
  cake_box: { shape: { window: "Коробка с окном", clear: "Прозрачная коробка", round: "Круглая коробка", open: "Подложка с бортиком" } },
  balloon: {
    shape: { round: "Круглый", heart: "Сердце", star: "Звезда" },
    finish: { matte: "Матовый", glossy: "Глянцевый", chrome: "Хром", confetti: "С конфетти" },
    text: { label: "Надпись", max: 24 },
  },
};

/** Приводит настройки к допустимым для вида товара: лишнее отбрасывает, пустое заполняет первым вариантом. */
export function cleanOptions(kind: ItemKind, raw: Record<string, unknown>): ItemOptions {
  const spec = ITEM_OPTIONS[kind];
  const out: ItemOptions = {};
  if (!spec) return out;
  const pick = (c: Choice, v: unknown) => (typeof v === "string" && Object.hasOwn(c, v) ? v : Object.keys(c)[0]);
  if (spec.shape) out.shape = pick(spec.shape, raw.shape);
  if (spec.finish) out.finish = pick(spec.finish, raw.finish);
  if (spec.size) {
    const n = Math.round(Number(raw.size));
    out.size = raw.size !== "" && raw.size != null && Number.isFinite(n) ? Math.min(spec.size.max, Math.max(spec.size.min, n)) : spec.size.def;
  }
  if (spec.text) {
    const s = String(raw.text ?? "").trim().slice(0, spec.text.max);
    if (s) out.text = s;
  }
  return out;
}
