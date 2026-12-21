import { notFound } from "next/navigation";
import Link from "next/link";
import { CATEGORIES, type CategoryKey } from "@/lib/format";
import { listShops } from "@/lib/queries";
import { ShopCard } from "@/components/ShopCard";
import { Empty } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return { title: CATEGORIES[category as CategoryKey]?.title ?? "Каталог" };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ category: string }>; searchParams: Promise<{ q?: string }> }) {
  const { category } = await params;
  const { q } = await searchParams;
  const cat = CATEGORIES[category as CategoryKey];
  if (!cat) notFound();
  const query = (q ?? "").trim().toLowerCase();
  const all = await listShops(category);
  const list = query ? all.filter((s) => s.name.toLowerCase().includes(query) || s.description.toLowerCase().includes(query)) : all;

  return (
    <div className="wrap py-8">
      <nav className="text-sm text-muted"><Link href="/" className="hover:text-ink">Главная</Link> / {cat.title}</nav>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold">{cat.title}</h1>
        <form className="w-full max-w-sm">
          <label className="sr" htmlFor="q2">Поиск</label>
          <input id="q2" name="q" defaultValue={q} className="input" placeholder="Название магазина" />
        </form>
      </div>
      {query && <p className="mt-3 text-sm text-muted">Найдено: {list.length}. <Link href={`/c/${category}`} className="link">Сбросить поиск</Link></p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => <ShopCard key={s.id} s={s} />)}
      </div>
      {!list.length && (
        <Empty
          title={cat.active ? "Ничего не нашлось" : `${cat.title} скоро появятся`}
          text={cat.active ? "Попробуйте другое название." : "Мы подключаем первые магазины в этом разделе. Пока загляните в цветы."}
          action={cat.active ? undefined : { href: "/c/flowers", label: "Перейти к цветам" }}
        />
      )}
    </div>
  );
}
