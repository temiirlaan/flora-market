import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { items } from "@/db/schema";
import { requireShop } from "@/lib/auth";
import { photosByIds } from "@/lib/queries";
import { fileUrl } from "@/lib/storage";
import { PageTitle } from "@/components/Shell";
import type { ItemKind } from "@/lib/types";
import { AddItem, ItemRow, type RowItem } from "@/components/CatalogForms";

export const metadata = { title: "Товары" };

type Section = { kind: ItemKind; title: string; add: string; hint: string };
const FLOWERS: Section[] = [
  { kind: "flower", title: "Цветы", add: "Добавить цветок", hint: "Цена за один цветок." },
  { kind: "wrapper", title: "Обёртки", add: "Добавить обёртку", hint: "Прозрачная плёнка у всех одинаковая — для неё фото не нужно." },
  { kind: "ribbon", title: "Ленты", add: "Добавить ленту", hint: "Если нет фото, лента рисуется выбранным цветом." },
];
const CAKES: Section[] = [
  { kind: "cake_tier", title: "Ярусы торта", add: "Добавить ярус", hint: "Корж определённого размера и формы. Цвет — цвет бисквита на срезе." },
  { kind: "cake_filling", title: "Начинки", add: "Добавить начинку", hint: "Доплата за один ярус. Цвет виден на срезе." },
  { kind: "cake_coating", title: "Покрытия", add: "Добавить покрытие", hint: "Доплата за один ярус." },
  { kind: "cake_decor", title: "Украшения", add: "Добавить украшение", hint: "Цена за весь торт. Без фото рисуется по виду и цвету." },
  { kind: "cake_box", title: "Упаковка для тортов", add: "Добавить упаковку", hint: "Рисуется по форме и цвету." },
];
const GIFTS: Section[] = [
  { kind: "toy", title: "Мягкие игрушки", add: "Добавить игрушку", hint: "Снимайте игрушку целиком на однотонном фоне." },
  { kind: "balloon", title: "Шары", add: "Добавить шар", hint: "Без фото рисуется по форме, цвету и материалу." },
];

export default async function CatalogPage() {
  const { shop } = await requireShop();
  const rows = await db.select().from(items).where(eq(items.shopId, shop.id)).orderBy(asc(items.sort), asc(items.name));
  const ph = await photosByIds(rows.map((r) => r.photoId));
  const list: RowItem[] = rows.map((r) => {
    const p = r.photoId ? ph.get(r.photoId) : undefined;
    return {
      id: r.id, kind: r.kind, name: r.name, price: r.price, color: r.color, options: r.options, isActive: r.isActive, isStandard: r.isStandard,
      photo: p ? { url: fileUrl(p.processedPath), status: p.status, moderation: p.moderation, error: p.error } : null,
    };
  });

  // сначала разделы своей категории; чужие, пока пустые, свёрнуты
  const cakes = shop.category === "cakes";
  const main = [...(cakes ? CAKES : FLOWERS), ...GIFTS];
  const other = cakes ? FLOWERS : CAKES;
  const section = (s: Section) => (
    <section key={s.kind} className="panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-extrabold">{s.title}</h2>
        <span className="text-sm text-muted">{s.hint}</span>
      </div>
      <div className="mt-2">
        {list.filter((i) => i.kind === s.kind).map((i) => <ItemRow key={i.id} shopId={shop.id} it={i} />)}
      </div>
      <AddItem shopId={shop.id} kind={s.kind} label={s.add} />
    </section>
  );

  return (
    <>
      <PageTitle>Товары</PageTitle>
      <details className="panel mb-6 p-5" open={!cakes && !list.some((i) => i.photo)}>
        <summary className="cursor-pointer font-bold">Как снимать фото, чтобы в конструкторе всё выглядело как настоящее</summary>
        <div className="mt-3 grid gap-4 text-[15px] md:grid-cols-2">
          <ul className="list-disc space-y-1 pl-5">
            <li>Один цветок со стеблем, вертикально, целиком в кадре.</li>
            <li>Однотонный фон, контрастный цветку: белые цветы — на тёмном, тёмные — на светлом.</li>
            <li>Дневной свет у окна, без вспышки и резких теней.</li>
            <li>Не меньше 1000 px по короткой стороне.</li>
          </ul>
          <ul className="list-disc space-y-1 pl-5">
            <li>Обёртку снимайте развёрнутой спереди, без цветов.</li>
            <li>Ленту — завязанным бантом.</li>
            <li>Фон убирается автоматически, цвет и резкость выравниваются.</li>
            <li>Перед публикацией фото проверяет администратор.</li>
          </ul>
        </div>
      </details>
      <div className="flex flex-col gap-6">
        {main.map(section)}
        <details className="group" open={list.some((i) => other.some((s) => s.kind === i.kind))}>
          <summary className="cursor-pointer font-bold">{cakes ? "Продаёте и цветы? Добавьте букеты" : "Продаёте и торты? Добавьте их сюда"}</summary>
          <div className="mt-4 flex flex-col gap-6">{other.map(section)}</div>
        </details>
      </div>
    </>
  );
}
