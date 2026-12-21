"use client";

import { favorites, useFavorites } from "@/lib/favorites";
import { useDict } from "@/lib/i18n/client";

export function FavButton({ slug, name, size = "sm" }: { slug: string; name: string; size?: "sm" | "md" }) {
  const list = useFavorites();
  const t = useDict();
  const on = list.includes(slug);
  const box = size === "md" ? "h-11 w-11" : "h-9 w-9";
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t.fav.remove(name) : t.fav.add(name)}
      title={on ? t.fav.on : t.fav.off}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); favorites.toggle(slug); }}
      className={`grid ${box} flex-none place-items-center rounded-full border transition-colors ${on ? "border-blush bg-blush text-berry" : "border-line bg-paper text-muted hover:text-berry"}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
