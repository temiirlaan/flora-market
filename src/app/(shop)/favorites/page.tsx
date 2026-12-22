import { listShops } from "@/lib/queries";
import { FavoritesList } from "@/components/FavoritesList";
import { getDict } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getDict()).favorites.title };
}

export default async function FavoritesPage() {
  const [shops, t] = await Promise.all([listShops(), getDict()]);
  const list = shops.map(({ slug, category, name, accent, logo, description, address, rating, reviews, bouquets }) => ({ slug, category, name, accent, logo, description, address, rating, reviews, bouquets }));
  return (
    <div className="wrap py-8">
      <h1 className="text-3xl font-extrabold">{t.favorites.title}</h1>
      <p className="mt-1 text-muted">{t.favorites.lead}</p>
      <div className="mt-6"><FavoritesList shops={list} /></div>
    </div>
  );
}
