import Link from "next/link";
import { notFound } from "next/navigation";
import { getShopBySlug, shopCatalog } from "@/lib/queries";
import { getUser } from "@/lib/auth";
import { Constructor } from "@/components/Constructor";
import { getDict } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getDict()).builder.title };
}

export default async function BuildPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ from?: string }> }) {
  const shop = await getShopBySlug((await params).slug);
  if (!shop) notFound();
  if (shop.status !== "active") {
    const u = await getUser();
    if (!(u && (u.role === "admin" || u.id === shop.ownerId))) notFound();
  }
  const { from } = await searchParams;
  const [cat, t] = await Promise.all([shopCatalog(shop.id), getDict()]);
  const items = cat.items.map(({ id, kind, name, price, color, isStandard, photo }) => ({ id, kind, name, price, color, isStandard, photo }));
  const valid = new Set(items.map((i) => i.id));
  const b = from ? cat.bouquets.find((x) => x.id === from) : undefined;
  // в составе готового букета могли остаться снятые с продажи позиции — убираем их
  const fromBouquet = b ? {
    id: b.id, name: b.name, description: b.description, price: b.price, photo: b.photo,
    composition: {
      flowers: Object.fromEntries(Object.entries(b.composition.flowers).filter(([id]) => valid.has(id))),
      wrapperId: b.composition.wrapperId && valid.has(b.composition.wrapperId) ? b.composition.wrapperId : null,
      ribbonId: b.composition.ribbonId && valid.has(b.composition.ribbonId) ? b.composition.ribbonId : null,
      doubleLayer: b.composition.doubleLayer,
    },
  } : null;

  return (
    <div className="wrap py-6">
      <nav className="text-sm text-muted">
        <Link href="/" className="hover:text-ink">{t.category.home}</Link> / <Link href={`/s/${shop.slug}`} className="hover:text-ink">{shop.name}</Link> / {t.builder.crumb}
      </nav>
      <h1 className="mb-5 mt-2 text-3xl font-extrabold">{fromBouquet ? t.builder.edit(fromBouquet.name) : t.builder.own}</h1>
      <Constructor shop={{ id: shop.id, slug: shop.slug, name: shop.name, doubleLayerPrice: shop.doubleLayerPrice }} items={items} from={fromBouquet} />
    </div>
  );
}
