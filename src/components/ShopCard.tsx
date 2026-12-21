import Link from "next/link";
import { Rating, ShopLogo } from "./ui";
import { FavButton } from "./FavButton";
import { plural } from "@/lib/format";
import type { PhotoView } from "@/lib/types";

type S = { slug: string; name: string; accent: string; logo: PhotoView; description: string; address: string; rating: number; reviews: number; bouquets: number };

export function ShopCard({ s }: { s: S }) {
  return (
    <Link href={`/s/${s.slug}`} className="panel group flex flex-col gap-4 p-5 transition-colors hover:border-line-strong">
      <div className="flex items-center gap-4">
        <ShopLogo name={s.name} accent={s.accent} logo={s.logo} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-lg font-bold group-hover:text-berry">{s.name}</h3>
          <Rating value={s.rating} count={s.reviews} />
        </div>
        <FavButton slug={s.slug} name={s.name} />
      </div>
      <p className="line-clamp-2 text-[14px] text-muted">{s.description}</p>
      <div className="mt-auto flex items-center justify-between text-sm">
        <span className="truncate text-muted">{s.address.replace(/^Алматы,\s*/, "")}</span>
        <span className="flex-none font-semibold">{s.bouquets} {plural(s.bouquets, "букет", "букета", "букетов")}</span>
      </div>
    </Link>
  );
}
