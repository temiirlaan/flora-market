"use client";

import { useFavorites } from "@/lib/favorites";
import { useDict } from "@/lib/i18n/client";
import { ShopCard } from "./ShopCard";
import { Empty } from "./ui";

type S = Parameters<typeof ShopCard>[0]["s"];

export function FavoritesList({ shops }: { shops: S[] }) {
  const fav = useFavorites();
  const t = useDict();
  const list = fav.map((slug) => shops.find((s) => s.slug === slug)).filter((s): s is S => !!s);
  if (!list.length) {
    return <Empty title={t.favorites.empty} text={t.favorites.emptyText} action={{ href: "/c/flowers", label: t.home.pickShop }} />;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((s) => <ShopCard key={s.slug} s={s} />)}
    </div>
  );
}
