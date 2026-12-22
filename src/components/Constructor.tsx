"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { BouquetCanvas, type BouquetCanvasHandle } from "./BouquetCanvas";
import { CakeEditor, emptyCake, ExtrasPicker, ItemThumb, nextTier, PickCard, Stepper } from "./BuilderParts";
import { cart } from "@/lib/cart";
import { hasCake, hasFlowers, isEmpty, MAX_EXTRAS } from "@/lib/composition";
import { describe } from "@/lib/describe";
import { money } from "@/lib/format";
import { useDict } from "@/lib/i18n/client";
import { compositionPrice, flowerCount, MAX_STEMS_PER_FLOWER, MAX_STEMS_TOTAL, sameComposition } from "@/lib/pricing";
import type { CatalogItem, Composition, PhotoView, ReadyBouquet } from "@/lib/types";

type Props = {
  shop: { id: string; slug: string; name: string; doubleLayerPrice: number };
  items: CatalogItem[];
  postcards: { id: string; name: string; price: number; photo: PhotoView }[];
  from: ReadyBouquet | null;
};

export function Constructor({ shop, items, postcards, from }: Props) {
  const router = useRouter();
  const canvas = useRef<BouquetCanvasHandle>(null);
  const flowers = items.filter((i) => i.kind === "flower");
  const wrappers = items.filter((i) => i.kind === "wrapper");
  const ribbons = items.filter((i) => i.kind === "ribbon");
  const sellsCakes = items.some((i) => i.kind === "cake_tier");
  // кондитерской сразу показываем торт из одного яруса, чтобы не начинать с пустой картинки
  const firstTier = !from && sellsCakes && !flowers.length ? nextTier([], items) : null;

  const initial: Composition = from?.composition ?? {
    flowers: {},
    wrapperId: wrappers.find((w) => !w.isStandard)?.id ?? wrappers[0]?.id ?? null,
    ribbonId: ribbons[0]?.id ?? null,
    doubleLayer: false,
    ...(firstTier ? { cake: { ...emptyCake(), tiers: [firstTier] } } : {}),
  };
  const [c, setC] = useState<Composition>(() => ({ ...initial, flowers: { ...initial.flowers } }));
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cut, setCut] = useState(true);
  const [postcardId, setPostcardId] = useState<string | null>(null);
  const t = useDict().builder;

  const total = flowerCount(c);
  const empty = isEmpty(c);
  const unchanged = !!from && sameComposition(c, from.composition);
  const price = unchanged ? from!.price : compositionPrice(c, items, shop.doubleLayerPrice);
  const lines = useMemo(() => describe(c, items), [c, items]);

  function setCount(id: string, n: number) {
    const cur = c.flowers[id] ?? 0;
    let next = Math.max(0, Math.min(MAX_STEMS_PER_FLOWER, Math.floor(Number.isFinite(n) ? n : 0)));
    const room = MAX_STEMS_TOTAL - (total - cur);
    if (next > room) { next = room; setMsg(t.max(MAX_STEMS_TOTAL)); } else setMsg(null);
    const fl = { ...c.flowers, [id]: next };
    if (!next) delete fl[id];
    setC({ ...c, flowers: fl });
  }

  function add() {
    if (empty) { setMsg(sellsCakes ? t.addAnything : t.addOne); return; }
    setBusy(true);
    const preview = unchanged && from?.photo ? from.photo.url : canvas.current?.snapshot() ?? null;
    cart.add({
      shopId: shop.id, shopSlug: shop.slug, shopName: shop.name,
      title: unchanged ? from!.name : from ? t.changed(from.name) : hasFlowers(c) ? t.ownName : hasCake(c) ? t.ownCakeName : t.ownSet,
      bouquetId: from?.id ?? null, composition: c, lines, price, preview, postcardId,
    });
    router.push("/cart?added=1");
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
      <div className="sticky top-16 z-10 -mx-4 self-start bg-mist px-4 pb-2 pt-1 lg:top-20 lg:mx-0 lg:bg-transparent lg:p-0">
        <div>
          <div className="mx-auto max-w-[min(100%,30dvh)] overflow-hidden rounded-[24px] border border-line bg-stage lg:max-w-[min(100%,calc((100dvh-220px)*0.833))]">
            <BouquetCanvas ref={canvas} composition={c} items={items} cut={cut} empty={sellsCakes ? t.canvasEmptyCake : undefined} />
          </div>
        </div>
        {hasCake(c) && (
          <label className="mx-auto mt-2 flex w-fit items-center gap-2 text-sm font-semibold lg:mt-3">
            <input type="checkbox" className="h-4 w-4 accent-[var(--color-berry)]" checked={cut} onChange={(e) => setCut(e.target.checked)} /> {t.showCut}
          </label>
        )}
        <p className="mt-3 hidden text-center text-sm text-muted lg:block">{hasCake(c) ? t.hintCake : t.hint}</p>
      </div>

      <div className="flex flex-col gap-4 pb-28">
        {sellsCakes && <CakeEditor cake={c.cake ?? emptyCake()} items={items} onChange={(cake) => { setMsg(null); setC({ ...c, cake: cake.tiers.length ? cake : null }); }} />}

        {(!!flowers.length || !sellsCakes) && <section className="panel p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-extrabold">{t.flowers}</h2>
            <span className="text-sm text-muted">{t.stems(total)}</span>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {flowers.map((f) => {
              const n = c.flowers[f.id] ?? 0;
              return (
                <li key={f.id} className="flex items-center gap-3 py-3">
                  <ItemThumb it={f} />
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 font-semibold leading-tight">{f.name}</div>
                    <div className="text-sm text-muted">{money(f.price)} {t.each}</div>
                  </div>
                  <Stepper name={f.name} value={n} onChange={(v) => setCount(f.id, v)} />
                </li>
              );
            })}
          </ul>
          {!flowers.length && <p className="text-sm text-muted">{t.noFlowers}</p>}
        </section>}

        {!!flowers.length && <section className="panel p-5">
          <h2 className="text-lg font-extrabold">{t.wrapper}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[...wrappers, null].map((w) => (
              <PickCard key={w?.id ?? "none"} it={w} none={t.noWrapper} active={(w?.id ?? null) === c.wrapperId}
                onClick={() => setC({ ...c, wrapperId: w?.id ?? null, doubleLayer: w ? c.doubleLayer : false })} />
            ))}
          </div>
          <label className={`mt-3 flex items-center gap-3 rounded-xl border border-line p-3 ${c.wrapperId ? "" : "opacity-50"}`}>
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-berry)]" checked={c.doubleLayer} disabled={!c.wrapperId}
              onChange={(e) => setC({ ...c, doubleLayer: e.target.checked })} />
            <span className="flex-1 font-semibold">{t.doubleLayer}</span>
            <span className="text-sm text-muted">+{money(shop.doubleLayerPrice)}</span>
          </label>
        </section>}

        {!!flowers.length && <section className="panel p-5">
          <h2 className="text-lg font-extrabold">{t.ribbon}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...ribbons, null].map((r) => (
              <button key={r?.id ?? "none"} type="button" className="chip" aria-pressed={(r?.id ?? null) === c.ribbonId} onClick={() => setC({ ...c, ribbonId: r?.id ?? null })}>
                {r && <span className="swatch" style={{ background: r.color }} />}
                {r ? `${r.name} · ${money(r.price)}` : t.noRibbon}
              </button>
            ))}
          </div>
        </section>}

        <ExtrasPicker extras={c.extras ?? {}} items={items} onChange={(extras, full) => { setMsg(full ? t.maxExtras(MAX_EXTRAS) : null); setC({ ...c, extras }); }} />

        {!!postcards.length && (
          <section className="panel p-5">
            <h2 className="text-lg font-extrabold">{t.postcard}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[...postcards, null].map((p) => (
                <PostcardPick key={p?.id ?? "none"} p={p} none={t.noPostcard} free={t.free} active={(p?.id ?? null) === postcardId} onClick={() => setPostcardId(p?.id ?? null)} />
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">{t.postcardNote}</p>
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 backdrop-blur">
        <div className="wrap flex items-center gap-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="text-xl font-extrabold">{empty ? (sellsCakes ? t.addAnything : t.addFlowers) : money(price)}</div>
            <div className="truncate text-sm text-muted">
              {msg ?? (unchanged ? (hasCake(c) ? t.readyCake : t.ready)(from!.name) : [hasCake(c) && t.tiers(c.cake!.tiers.length), (total > 0 || !sellsCakes) && t.stems(total), shop.name].filter(Boolean).join(" · "))}
            </div>
          </div>
          <Link href={`/s/${shop.slug}`} className="btn btn-ghost hidden sm:inline-flex">{t.back}</Link>
          <button type="button" className="btn btn-lg" onClick={add} disabled={busy || empty}>{t.toCart}</button>
        </div>
      </div>
    </div>
  );
}

function PostcardPick({ p, none, free, active, onClick }: { p: Props["postcards"][number] | null; none: string; free: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`flex items-center gap-3 rounded-xl border p-2 text-left text-sm ${active ? "border-berry bg-blush" : "border-line bg-paper hover:bg-mist"}`}>
      {p?.photo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={p.photo.url} alt="" className="h-14 w-14 flex-none rounded-xl bg-mist object-cover" loading="lazy" />
        : <span className="grid h-14 w-14 flex-none place-items-center rounded-xl bg-mist text-xl text-muted" aria-hidden>{p ? "✉" : "—"}</span>}
      <span className="min-w-0">
        <span className="line-clamp-2 font-semibold leading-tight">{p?.name ?? none}</span>
        {p && <span className="text-muted">{p.price ? money(p.price) : free}</span>}
      </span>
    </button>
  );
}
