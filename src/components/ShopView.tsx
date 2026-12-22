"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BouquetCanvas } from "./BouquetCanvas";
import { cart } from "@/lib/cart";
import { snapshotComposition } from "@/lib/scene-render";
import { describe } from "@/lib/describe";
import { money } from "@/lib/format";
import { useDict } from "@/lib/i18n/client";
import type { CatalogItem, ReadyBouquet } from "@/lib/types";

type ShopInfo = { id: string; slug: string; name: string };

function BouquetImage({ b, items }: { b: ReadyBouquet; items: CatalogItem[] }) {
  if (b.photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={b.photo.url} alt={b.name} className="aspect-[5/6] w-full object-cover" loading="lazy" />;
  }
  return <div className="bg-stage"><BouquetCanvas composition={b.composition} items={items} label={b.name} /></div>;
}

export function ShopView({ shop, items, bouquets }: { shop: ShopInfo; items: CatalogItem[]; bouquets: ReadyBouquet[] }) {
  const [open, setOpen] = useState<ReadyBouquet | null>(null);
  const [added, setAdded] = useState(false);
  const t = useDict().shopView;
  const cakes = items.some((i) => i.kind === "cake_tier");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  async function addToCart(b: ReadyBouquet) {
    setAdded(true);
    const preview = b.photo?.url ?? (await snapshotComposition(b.composition, items).catch(() => null));
    cart.add({
      shopId: shop.id, shopSlug: shop.slug, shopName: shop.name, title: b.name, bouquetId: b.id,
      composition: b.composition, lines: describe(b.composition, items), price: b.price, preview,
    });
    setTimeout(() => { setAdded(false); setOpen(null); }, 900);
  }

  return (
    <>
      {bouquets.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {bouquets.map((b) => (
            <button key={b.id} type="button" onClick={() => setOpen(b)} className="tile group overflow-hidden border border-line text-left hover:border-line-strong">
              <BouquetImage b={b} items={items} />
              <div className="p-3">
                <div className="text-[17px] font-extrabold">{money(b.price)}</div>
                <div className="truncate font-semibold group-hover:text-berry">{b.name}</div>
                <div className="line-clamp-1 text-[13px] text-muted">{b.description}</div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <p className="panel p-6 text-muted">{cakes ? t.emptyCake : t.empty}</p>
      )}

      <Link href={`/s/${shop.slug}/build`} className="btn btn-lg fixed bottom-5 right-[max(20px,calc(50%-580px))] z-20 shadow-[0_10px_30px_rgba(158,42,85,0.35)]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
        {cakes ? t.createCake : t.create}
      </Link>

      {open && (
        <div className="fade-in fixed inset-0 z-40 flex items-end justify-center bg-black/45 md:items-center" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label={open.name} className="sheet-in max-h-[92dvh] w-full max-w-3xl overflow-auto rounded-t-3xl bg-paper md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="grid md:grid-cols-2">
              <div className="overflow-hidden md:rounded-l-3xl"><BouquetImage b={open} items={items} /></div>
              <div className="flex flex-col gap-4 p-6">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-2xl font-extrabold">{open.name}</h2>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(null)} aria-label={t.close}>✕</button>
                </div>
                {open.description && <p className="text-muted">{open.description}</p>}
                <div>
                  <h3 className="text-sm font-semibold text-muted">{t.composition}</h3>
                  <ul className="mt-2 space-y-1 text-[15px]">
                    {describe(open.composition, items).map((l) => <li key={l}>{l}</li>)}
                  </ul>
                </div>
                <div className="mt-auto text-2xl font-extrabold">{money(open.price)}</div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button type="button" className={`btn btn-lg flex-1 ${added ? "btn-sage" : ""}`} onClick={() => addToCart(open)} disabled={added}>
                    {added ? t.added : t.add}
                  </button>
                  <Link href={`/s/${shop.slug}/build?from=${open.id}`} className="btn btn-lg btn-ghost flex-1">{t.edit}</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
