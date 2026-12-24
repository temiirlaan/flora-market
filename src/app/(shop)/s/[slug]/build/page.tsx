import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getShopBySlug, shopCatalog, shopPostcards } from "@/lib/queries";
import { getUser } from "@/lib/auth";
import { isShopOpen } from "@/lib/plans";
import { pruneComposition } from "@/lib/composition";
import { Constructor } from "@/components/Constructor";
import { getDict } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

// нужны и заголовку вкладки, и странице — читаем из базы один раз
const loadShop = cache(getShopBySlug), loadCatalog = cache((shopId: string) => shopCatalog(shopId));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const [shop, t] = await Promise.all([loadShop((await params).slug), getDict()]);
  const cakes = shop && (await loadCatalog(shop.id)).items.some((i) => i.kind === "cake_tier");
  return { title: cakes ? t.builder.titleCake : t.builder.title };
}

export default async function BuildPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ from?: string }> }) {
  const shop = await loadShop((await params).slug);
  if (!shop) notFound();
  if (!isShopOpen(shop)) {
    const u = await getUser();
    if (!(u && (u.role === "admin" || u.id === shop.ownerId))) notFound();
  }
  const { from } = await searchParams;
  const [cat, postcards, t] = await Promise.all([loadCatalog(shop.id), shopPostcards([shop.id]), getDict()]);
  const items = cat.items.map(({ id, kind, name, price, color, options, isStandard, photo }) => ({ id, kind, name, price, color, options, isStandard, photo }));
  const b = from ? cat.bouquets.find((x) => x.id === from) : undefined;
  const cakes = items.some((i) => i.kind === "cake_tier");
  const cards = postcards.map(({ id, name, price, photo }) => ({ id, name, price, photo }));
  // в составе готового букета могли остаться снятые с продажи позиции — убираем их
  const fromBouquet = b ? {
    id: b.id, name: b.name, description: b.description, price: b.price, photo: b.photo,
    composition: pruneComposition(b.composition, items),
  } : null;

  return (
    <div className="wrap py-6">
      <nav className="text-sm text-muted">
        <Link href="/" className="hover:text-ink">{t.category.home}</Link> / <Link href={`/s/${shop.slug}`} className="hover:text-ink">{shop.name}</Link> / {t.builder.crumb}
      </nav>
      <h1 className="mb-5 mt-2 text-3xl font-extrabold">{fromBouquet ? t.builder.edit(fromBouquet.name) : cakes ? t.builder.ownCake : t.builder.own}</h1>
      <Constructor shop={{ id: shop.id, slug: shop.slug, name: shop.name, doubleLayerPrice: shop.doubleLayerPrice }} items={items} postcards={cards} from={fromBouquet} />
    </div>
  );
}
