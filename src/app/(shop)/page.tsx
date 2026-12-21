import Link from "next/link";
import { CATEGORIES, type CategoryKey } from "@/lib/format";
import { listShops, shopCatalog } from "@/lib/queries";
import { ShopCard } from "@/components/ShopCard";
import { HeroDemo } from "@/components/HeroDemo";

export const dynamic = "force-dynamic";

const ICONS: Record<CategoryKey, React.ReactNode> = {
  flowers: <path d="M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 0v12m0-5c-2 0-4-1.5-5-4m5 6c2 0 4-1.5 5-4M8 6.5a3 3 0 1 0-1 5.5m9-5.5a3 3 0 1 1 1 5.5" />,
  cakes: <path d="M4 20h16M5 20v-6h14v6M7 14v-3h10v3M12 11V8m0-3v.01M9 8h6" />,
  bakery: <path d="M4 15c0-4 3.6-7 8-7s8 3 8 7c0 2-1.5 3-3 3H7c-1.5 0-3-1-3-3Zm5-6 1 9m5-9-1 9" />,
  other: <path d="M4 10h16v10H4zM3 7h18v3H3zm9 0v13M12 7c-1-3-5-3-5-1s3 1 5 1Zm0 0c1-3 5-3 5-1s-3 1-5 1Z" />,
};

export default async function Home() {
  const shops = await listShops("flowers");
  const top = shops[0];
  let demo: { items: Awaited<ReturnType<typeof shopCatalog>>["items"]; composition: import("@/lib/types").Composition } | null = null;
  if (top) {
    const cat = await shopCatalog(top.id);
    const b = cat.bouquets[0];
    if (b) demo = { items: cat.items, composition: b.composition };
  }

  return (
    <>
      <section className="border-b border-line bg-paper">
        <div className="wrap grid items-center gap-10 py-10 md:grid-cols-[1.05fr_1fr] md:py-16">
          <div>
            <h1 className="text-[40px] font-extrabold md:text-[56px]">Букет, который вы собрали сами</h1>
            <p className="mt-5 max-w-lg text-[17px] text-muted">
              Выберите цветочный магазин Алматы, сложите букет из его цветов, обёртки и ленты — и магазин соберёт его точно по вашей картинке.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/c/flowers" className="btn btn-lg">Выбрать магазин</Link>
              {top && <Link href={`/s/${top.slug}/build`} className="btn btn-lg btn-ghost">Открыть конструктор</Link>}
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 text-sm">
              <div><dt className="text-muted">Магазинов</dt><dd className="text-xl font-extrabold">{shops.length}</dd></div>
              <div><dt className="text-muted">Доставка</dt><dd className="text-xl font-extrabold">от 2 ч</dd></div>
              <div><dt className="text-muted">Оплата</dt><dd className="text-xl font-extrabold">курьеру</dd></div>
            </dl>
          </div>
          {demo ? <HeroDemo items={demo.items} composition={demo.composition} /> : <div className="aspect-[5/6] rounded-[28px] bg-blush" />}
        </div>
      </section>

      <section className="wrap py-12">
        <h2 className="text-2xl font-extrabold">Что заказать</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {(Object.keys(CATEGORIES) as CategoryKey[]).map((k) => {
            const c = CATEGORIES[k];
            const body = (
              <>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONS[k]}</svg>
                <span className="mt-6 text-lg font-bold">{c.title}</span>
                <span className="text-sm text-muted">{c.active ? c.short : "Скоро на Flora"}</span>
              </>
            );
            return c.active ? (
              <Link key={k} href={`/c/${k}`} className="tile flex flex-col border border-line p-5 text-berry hover:border-berry [&>span]:text-ink">{body}</Link>
            ) : (
              <div key={k} className="tile flex flex-col border border-dashed border-line p-5 text-muted" aria-disabled>{body}</div>
            );
          })}
        </div>
      </section>

      <section className="wrap pb-4">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-extrabold">Цветочные магазины</h2>
          <Link href="/c/flowers" className="link text-sm">Все магазины</Link>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shops.slice(0, 6).map((s) => <ShopCard key={s.id} s={s} />)}
        </div>
      </section>

      <section className="wrap py-12">
        <h2 className="text-2xl font-extrabold">Как сделать заказ</h2>
        <ol className="mt-5 grid gap-4 md:grid-cols-3">
          {[
            ["Выберите магазин", "Сравните рейтинг и отзывы — у каждого магазина свои цветы и цены."],
            ["Соберите букет", "Цветы поштучно, обёртка, лента. Цена и картинка меняются сразу."],
            ["Получите доставку", "Магазин подтвердит заказ и соберёт букет по вашей картинке."],
          ].map(([t, d], i) => (
            <li key={t} className="panel flex gap-4 p-5">
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-blush font-extrabold text-berry">{i + 1}</span>
              <div><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-muted">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
