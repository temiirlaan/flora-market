import { listShops } from "@/lib/queries";
import { FavoritesList } from "@/components/FavoritesList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Избранное" };

export default async function FavoritesPage() {
  const shops = await listShops();
  const list = shops.map(({ slug, name, accent, logo, description, address, rating, reviews, bouquets }) => ({ slug, name, accent, logo, description, address, rating, reviews, bouquets }));
  return (
    <div className="wrap py-8">
      <h1 className="text-3xl font-extrabold">Избранное</h1>
      <p className="mt-1 text-muted">Магазины, которые вы отметили сердечком. Список хранится на этом устройстве.</p>
      <div className="mt-6"><FavoritesList shops={list} /></div>
    </div>
  );
}
