"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { BouquetCanvas, type BouquetCanvasHandle } from "./BouquetCanvas";
import { cart } from "@/lib/cart";
import { describe } from "@/lib/describe";
import { money, plural } from "@/lib/format";
import { compositionPrice, flowerCount, MAX_STEMS_PER_FLOWER, MAX_STEMS_TOTAL, sameComposition } from "@/lib/pricing";
import type { CatalogItem, Composition, ReadyBouquet } from "@/lib/types";

type Props = {
  shop: { id: string; slug: string; name: string; doubleLayerPrice: number };
  items: CatalogItem[];
  from: ReadyBouquet | null;
};

function Thumb({ it }: { it: CatalogItem }) {
  if (it.photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={it.photo.url} alt="" className="h-14 w-14 flex-none rounded-xl bg-mist object-contain p-1" loading="lazy" />;
  }
  return (
    <span className="grid h-14 w-14 flex-none place-items-center rounded-xl bg-mist">
      <span className="h-8 w-8 rounded-full border border-black/10" style={{ background: `radial-gradient(circle at 35% 35%, #fff8, transparent 60%), ${it.color}` }} />
    </span>
  );
}

export function Constructor({ shop, items, from }: Props) {
  const router = useRouter();
  const canvas = useRef<BouquetCanvasHandle>(null);
  const flowers = items.filter((i) => i.kind === "flower");
  const wrappers = items.filter((i) => i.kind === "wrapper");
  const ribbons = items.filter((i) => i.kind === "ribbon");

  const initial: Composition = from?.composition ?? {
    flowers: {},
    wrapperId: wrappers.find((w) => !w.isStandard)?.id ?? wrappers[0]?.id ?? null,
    ribbonId: ribbons[0]?.id ?? null,
    doubleLayer: false,
  };
  const [c, setC] = useState<Composition>(() => ({ ...initial, flowers: { ...initial.flowers } }));
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const total = flowerCount(c);
  const unchanged = !!from && sameComposition(c, from.composition);
  const price = unchanged ? from!.price : compositionPrice(c, items, shop.doubleLayerPrice);
  const lines = useMemo(() => describe(c, items), [c, items]);

  function setCount(id: string, n: number) {
    const cur = c.flowers[id] ?? 0;
    let next = Math.max(0, Math.min(MAX_STEMS_PER_FLOWER, Math.floor(Number.isFinite(n) ? n : 0)));
    const room = MAX_STEMS_TOTAL - (total - cur);
    if (next > room) { next = room; setMsg(`В одном букете — до ${MAX_STEMS_TOTAL} цветов`); } else setMsg(null);
    const fl = { ...c.flowers, [id]: next };
    if (!next) delete fl[id];
    setC({ ...c, flowers: fl });
  }

  function add() {
    if (!total) { setMsg("Добавьте хотя бы один цветок"); return; }
    setBusy(true);
    const preview = unchanged && from?.photo ? from.photo.url : canvas.current?.snapshot() ?? null;
    cart.add({
      shopId: shop.id, shopSlug: shop.slug, shopName: shop.name,
      title: unchanged ? from!.name : from ? `${from.name}, изменённый` : "Свой букет",
      bouquetId: from?.id ?? null, composition: c, lines, price, preview,
    });
    router.push("/cart?added=1");
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
      <div className="lg:sticky lg:top-20 lg:self-start">
        <div className="sticky top-16 z-10 -mx-4 bg-mist px-4 pb-2 lg:static lg:mx-0 lg:p-0">
          <div className="mx-auto max-w-[min(100%,30dvh)] overflow-hidden rounded-[24px] border border-line bg-[radial-gradient(circle_at_50%_35%,#ffffff_0%,#f3e9ee_75%)] lg:max-w-[min(100%,calc((100dvh-220px)*0.833))]">
            <BouquetCanvas ref={canvas} composition={c} items={items} />
          </div>
        </div>
        <p className="mt-3 hidden text-center text-sm text-muted lg:block">Картинка показывает состав и цвета. Магазин соберёт букет из настоящих цветов по этому макету.</p>
      </div>

      <div className="flex flex-col gap-4 pb-28">
        <section className="panel p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-extrabold">Цветы</h2>
            <span className="text-sm text-muted">{total} {plural(total, "цветок", "цветка", "цветов")}</span>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {flowers.map((f) => {
              const n = c.flowers[f.id] ?? 0;
              return (
                <li key={f.id} className="flex items-center gap-3 py-3">
                  <Thumb it={f} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{f.name}</div>
                    <div className="text-sm text-muted">{money(f.price)} за шт.</div>
                  </div>
                  <div className="flex items-center gap-1" role="group" aria-label={`Количество: ${f.name}`}>
                    <button type="button" className="btn btn-ghost btn-sm w-9 px-0" onClick={() => setCount(f.id, n - 1)} disabled={!n} aria-label="Убрать один">−</button>
                    <input
                      className="input input-sm w-12 text-center font-bold" inputMode="numeric" value={n} aria-label={f.name}
                      onChange={(e) => setCount(f.id, parseInt(e.target.value.replace(/\D/g, "") || "0", 10))}
                    />
                    <button type="button" className="btn btn-ghost btn-sm w-9 px-0" onClick={() => setCount(f.id, n + 1)} aria-label="Добавить один">+</button>
                  </div>
                </li>
              );
            })}
          </ul>
          {!flowers.length && <p className="text-sm text-muted">Магазин ещё не добавил цветы.</p>}
        </section>

        <section className="panel p-5">
          <h2 className="text-lg font-extrabold">Обёртка</h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[...wrappers, null].map((w) => {
              const active = (w?.id ?? null) === c.wrapperId;
              return (
                <button key={w?.id ?? "none"} type="button" aria-pressed={active}
                  onClick={() => setC({ ...c, wrapperId: w?.id ?? null, doubleLayer: w ? c.doubleLayer : false })}
                  className={`flex items-center gap-3 rounded-xl border p-2 text-left text-sm ${active ? "border-berry bg-blush" : "border-line bg-paper hover:bg-mist"}`}>
                  {w ? <Thumb it={w} /> : <span className="grid h-14 w-14 place-items-center rounded-xl bg-mist text-muted">—</span>}
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{w?.name ?? "Без обёртки"}</span>
                    <span className="text-muted">{w ? money(w.price) : "0 ₸"}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <label className={`mt-3 flex items-center gap-3 rounded-xl border border-line p-3 ${c.wrapperId ? "" : "opacity-50"}`}>
            <input type="checkbox" className="h-5 w-5 accent-[var(--color-berry)]" checked={c.doubleLayer} disabled={!c.wrapperId}
              onChange={(e) => setC({ ...c, doubleLayer: e.target.checked })} />
            <span className="flex-1 font-semibold">Двойной слой</span>
            <span className="text-sm text-muted">+{money(shop.doubleLayerPrice)}</span>
          </label>
        </section>

        <section className="panel p-5">
          <h2 className="text-lg font-extrabold">Лента</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...ribbons, null].map((r) => (
              <button key={r?.id ?? "none"} type="button" className="chip" aria-pressed={(r?.id ?? null) === c.ribbonId} onClick={() => setC({ ...c, ribbonId: r?.id ?? null })}>
                {r && <span className="swatch" style={{ background: r.color }} />}
                {r ? `${r.name} · ${money(r.price)}` : "Без ленты"}
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 backdrop-blur">
        <div className="wrap flex items-center gap-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="text-xl font-extrabold">{total ? money(price) : "Добавьте цветы"}</div>
            <div className="truncate text-sm text-muted">
              {msg ?? (unchanged ? `Готовый букет «${from!.name}»` : `${total} ${plural(total, "цветок", "цветка", "цветов")} · ${shop.name}`)}
            </div>
          </div>
          <Link href={`/s/${shop.slug}`} className="btn btn-ghost hidden sm:inline-flex">Назад к магазину</Link>
          <button type="button" className="btn btn-lg" onClick={add} disabled={busy || !total}>В корзину</button>
        </div>
      </div>
    </div>
  );
}
