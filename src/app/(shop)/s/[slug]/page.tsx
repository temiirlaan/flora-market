import Link from "next/link";
import { notFound } from "next/navigation";
import { getShopBySlug, shopCatalog, shopReviews } from "@/lib/queries";
import { getUser } from "@/lib/auth";
import { Rating, ShopLogo } from "@/components/ui";
import { ShopView } from "@/components/ShopView";
import { FavButton } from "@/components/FavButton";
import { CATEGORIES } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = await getShopBySlug((await params).slug);
  return { title: s?.name ?? "Магазин" };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await getShopBySlug((await params).slug);
  if (!shop) notFound();
  if (shop.status !== "active") {
    const u = await getUser();
    if (!(u && (u.role === "admin" || u.id === shop.ownerId))) notFound();
  }
  const [cat, revs] = await Promise.all([shopCatalog(shop.id), shopReviews(shop.id)]);
  const bouquets = cat.bouquets.map((b) => ({ id: b.id, name: b.name, description: b.description, price: b.price, composition: b.composition, photo: b.photo }));
  const items = cat.items.map(({ id, kind, name, price, color, isStandard, photo }) => ({ id, kind, name, price, color, isStandard, photo }));

  return (
    <div className="pb-24">
      <section className="border-b border-line bg-paper">
        <div className="wrap py-6">
          <nav className="text-sm text-muted"><Link href="/" className="hover:text-ink">Главная</Link> / <Link href={`/c/${shop.category}`} className="hover:text-ink">{CATEGORIES[shop.category].title}</Link> / {shop.name}</nav>
          {shop.status !== "active" && <p className="notice notice-info mt-3">Магазин ещё не опубликован. Его видите только вы и администратор.</p>}
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <ShopLogo name={shop.name} accent={shop.accent} logo={shop.logo} size={76} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-extrabold">{shop.name}</h1>
                <FavButton slug={shop.slug} name={shop.name} size="md" />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                <Rating value={shop.rating} count={shop.reviews} size="md" />
                <span className="text-sm text-muted">{shop.address}</span>
              </div>
            </div>
          </div>
          {shop.description && <p className="mt-4 max-w-2xl text-muted">{shop.description}</p>}
        </div>
      </section>

      <section className="wrap py-8">
        <h2 className="mb-4 text-2xl font-extrabold">Готовые букеты</h2>
        <ShopView shop={{ id: shop.id, slug: shop.slug, name: shop.name }} items={items} bouquets={bouquets} />
      </section>

      <section className="wrap pb-8">
        <h2 className="mb-4 text-2xl font-extrabold">Отзывы</h2>
        {revs.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {revs.map((r) => (
              <article key={r.id} className="panel p-5">
                <div className="flex items-center justify-between">
                  <b>{r.authorName}</b>
                  <span className="stars" aria-label={`Оценка ${r.rating} из 5`}>{"★".repeat(r.rating)}<span className="text-line">{"★".repeat(5 - r.rating)}</span></span>
                </div>
                {r.text && <p className="mt-2 text-[15px]">{r.text}</p>}
                <time className="mt-2 block text-xs text-muted">{r.createdAt.toLocaleDateString("ru-RU")}</time>
              </article>
            ))}
          </div>
        ) : <p className="text-muted">Отзывов пока нет. Они появятся после первых заказов.</p>}
      </section>
    </div>
  );
}
