import { notFound } from "next/navigation";
import Link from "next/link";
import { CATEGORIES, type CategoryKey } from "@/lib/format";
import { listShops } from "@/lib/queries";
import { ShopCard } from "@/components/ShopCard";
import { Empty } from "@/components/ui";
import { getDict } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const t = await getDict();
  return { title: category in CATEGORIES ? t.cat[category as CategoryKey].title : t.menu.catalog };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ category: string }>; searchParams: Promise<{ q?: string }> }) {
  const { category } = await params;
  const { q } = await searchParams;
  const cat = CATEGORIES[category as CategoryKey];
  if (!cat) notFound();
  const query = (q ?? "").trim().toLowerCase();
  const [all, t] = await Promise.all([listShops(category), getDict()]);
  const title = t.cat[category as CategoryKey].title;
  const tc = t.category;
  const list = query ? all.filter((s) => s.name.toLowerCase().includes(query) || s.description.toLowerCase().includes(query)) : all;

  return (
    <div className="wrap py-8">
      <nav className="text-sm text-muted"><Link href="/" className="hover:text-ink">{tc.home}</Link> / {title}</nav>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <form className="w-full max-w-sm">
          <label className="sr" htmlFor="q2">{tc.search}</label>
          <input id="q2" name="q" defaultValue={q} className="input" placeholder={tc.searchPh} />
        </form>
      </div>
      {query && <p className="mt-3 text-sm text-muted">{tc.found(list.length)} <Link href={`/c/${category}`} className="link">{tc.reset}</Link></p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((s) => <ShopCard key={s.id} s={s} />)}
      </div>
      {!list.length && (
        <Empty
          title={cat.active ? tc.nothing : tc.soonTitle(title)}
          text={cat.active ? tc.tryOther : tc.soonText}
          action={cat.active ? undefined : { href: "/c/flowers", label: tc.toFlowers }}
        />
      )}
    </div>
  );
}
