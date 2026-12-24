"use client";

import Link from "next/link";
import { useDict, useLang } from "@/lib/i18n/client";
import { Rating, ShopLogo } from "./ui";
import { FavButton } from "./FavButton";
import type { PhotoView } from "@/lib/types";

type S = { slug: string; category: string; name: string; accent: string; logo: PhotoView; description: string; address: string; rating: number; reviews: number; bouquets: number; promoted?: boolean };

export function ShopCard({ s }: { s: S }) {
  const lang = useLang();
  const t = useDict();
  return (
    <Link href={`/s/${s.slug}`} className="panel group flex flex-col gap-4 p-5 transition-colors hover:border-line-strong">
      <div className="flex items-center gap-4">
        <ShopLogo name={s.name} accent={s.accent} logo={s.logo} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-bold group-hover:text-berry">{s.name}</h3>
          <Rating value={s.rating} count={s.reviews} lang={lang} />
          {s.promoted && <span className="mt-0.5 block text-xs text-muted">{t.plans.ad}</span>}
        </div>
        <FavButton slug={s.slug} name={s.name} />
      </div>
      <p className="line-clamp-2 text-[14px] text-muted">{s.description}</p>
      <div className="mt-auto flex items-center justify-between text-sm">
        <span className="truncate text-muted">{s.address.replace(/^Алматы,\s*/, "")}</span>
        <span className="flex-none font-semibold">{(s.category === "cakes" ? t.cakes : t.bouquets)(s.bouquets)}</span>
      </div>
    </Link>
  );
}
