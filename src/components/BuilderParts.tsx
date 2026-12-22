"use client";

import { useEffect, useRef } from "react";
import { extrasCount, MAX_DECOR, MAX_EXTRA_EACH, MAX_EXTRAS, MAX_INSCRIPTION, MAX_TIERS, sortTiers } from "@/lib/composition";
import { money } from "@/lib/format";
import { useDict } from "@/lib/i18n/client";
import { loadIconSprites, renderItemIcon } from "@/lib/scene-render";
import type { Cake, CakeTier, CatalogItem } from "@/lib/types";

/** Картинка товара: фото магазина или рисунок, такой же, как в конструкторе. */
export function ItemThumb({ it, size = 56 }: { it: Pick<CatalogItem, "kind" | "color" | "options" | "photo">; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { kind, color, options, photo } = it;
  const url = photo?.url;
  useEffect(() => {
    const c = ref.current;
    if (!c || url) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    c.width = c.height = size * dpr;
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    let alive = true;
    loadIconSprites({ kind, color, options }).then((sprites) => { if (alive) renderItemIcon(ctx, { kind, color, options }, size, sprites); });
    return () => { alive = false; };
  }, [kind, color, options, url, size]);
  const box = "flex-none rounded-xl bg-mist";
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" className={`${box} object-contain p-1`} style={{ width: size, height: size }} loading="lazy" />;
  return <canvas ref={ref} aria-hidden className={box} style={{ width: size, height: size }} />;
}

export function Stepper({ name, value, onChange }: { name: string; value: number; onChange: (n: number) => void }) {
  const t = useDict().builder;
  return (
    <div className="flex items-center gap-1" role="group" aria-label={t.qtyOf(name)}>
      <button type="button" className="btn btn-ghost btn-sm w-9 px-0" onClick={() => onChange(value - 1)} disabled={!value} aria-label={t.minus}>−</button>
      <input
        className="input input-sm w-12 text-center font-bold" inputMode="numeric" value={value} aria-label={name}
        onChange={(e) => onChange(parseInt(e.target.value.replace(/\D/g, "") || "0", 10))}
      />
      <button type="button" className="btn btn-ghost btn-sm w-9 px-0" onClick={() => onChange(value + 1)} aria-label={t.plus}>+</button>
    </div>
  );
}

/** Карточка «картинка — название — цена», которую можно выбрать. it = null — вариант «без». */
export function PickCard({ it, none, active, onClick, disabled, price }: { it: Pick<CatalogItem, "kind" | "color" | "options" | "photo" | "name" | "price"> | null; none?: string; active: boolean; onClick: () => void; disabled?: boolean; price?: string }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} disabled={disabled}
      className={`flex items-center gap-3 rounded-xl border p-2 text-left text-sm disabled:opacity-50 ${active ? "border-berry bg-blush" : "border-line bg-paper hover:bg-mist"}`}>
      {it ? <ItemThumb it={it} /> : <span className="grid h-14 w-14 flex-none place-items-center rounded-xl bg-mist text-muted">—</span>}
      <span className="min-w-0">
        <span className="line-clamp-2 font-semibold leading-tight">{it?.name ?? none}</span>
        <span className="text-muted">{price ?? (it ? money(it.price) : "0 ₸")}</span>
      </span>
    </button>
  );
}

const of = (items: CatalogItem[], kind: CatalogItem["kind"]) => items.filter((i) => i.kind === kind);

/** Новый ярус: на размер меньше верхнего, из того же бисквита. Если меньше уже некуда — на размер больше нижнего. */
export function nextTier(tiers: CakeTier[], items: CatalogItem[]): CakeTier | null {
  const size = (i?: CatalogItem) => i?.options.size ?? 0;
  const all = of(items, "cake_tier").sort((a, b) => size(b) - size(a));
  if (!all.length) return null;
  if (!tiers.length) return { tierId: (all.find((i) => size(i) <= 20) ?? all[0]).id, fillingId: of(items, "cake_filling")[0]?.id ?? null, coatingId: of(items, "cake_coating")[0]?.id ?? null };
  const get = (t: CakeTier) => all.find((i) => i.id === t.tierId);
  const last = tiers[tiers.length - 1], top = get(last), bottom = get(tiers[0]);
  const smaller = all.filter((i) => size(i) < size(top));
  const bigger = all.filter((i) => size(i) > size(bottom)).reverse();
  const pick = (all: CatalogItem[]) => {
    const alike = all.filter((i) => i.options.shape === top?.options.shape);
    const list = alike.length ? alike : all;
    const same = list.filter((i) => size(i) === size(list[0]));
    return same.find((i) => i.color === top?.color) ?? same[0];
  };
  return { ...last, tierId: (pick(smaller) ?? pick(bigger) ?? top ?? all[0]).id };
}

export const emptyCake = (): Cake => ({ tiers: [], decorIds: [], boxId: null, inscription: "" });

export function CakeEditor({ cake, items, onChange }: { cake: Cake; items: CatalogItem[]; onChange: (c: Cake) => void }) {
  const t = useDict().builder;
  const sizes = of(items, "cake_tier").sort((a, b) => (b.options.size ?? 0) - (a.options.size ?? 0) || a.price - b.price);
  const fillings = of(items, "cake_filling"), coatings = of(items, "cake_coating");
  const decor = of(items, "cake_decor"), boxes = of(items, "cake_box");
  const setTiers = (tiers: CakeTier[]) => onChange({ ...cake, tiers: sortTiers(tiers, items) });
  const setTier = (i: number, patch: Partial<CakeTier>) => setTiers(cake.tiers.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const fresh = nextTier(cake.tiers, items);

  const select = (label: string, list: CatalogItem[], value: string | null, set: (id: string | null) => void, none?: string) => (
    <label className="field">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <span className="swatch" style={{ background: list.find((i) => i.id === value)?.color ?? "transparent" }} />
        <select className="select min-w-0 flex-1" value={value ?? ""} onChange={(e) => set(e.target.value || null)}>
          {none && <option value="">{none}</option>}
          {list.map((i) => <option key={i.id} value={i.id}>{i.name} · {money(i.price)}</option>)}
        </select>
      </span>
    </label>
  );

  return (
    <>
      <section className="panel p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-extrabold">{t.cake}</h2>
          <span className="text-sm text-muted">{t.tiers(cake.tiers.length)}</span>
        </div>
        <ul className="mt-3 flex flex-col gap-3">
          {cake.tiers.map((x, i) => ({ x, i })).reverse().map(({ x, i }) => (
            <li key={i} className="rounded-2xl border border-line p-3" aria-label={t.tier(i, cake.tiers.length)}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold">{t.tier(i, cake.tiers.length)}</h3>
                <button type="button" className="text-sm font-semibold text-muted hover:text-danger" onClick={() => setTiers(cake.tiers.filter((_, k) => k !== i))}>{t.removeTier}</button>
              </div>
              <div className="mt-2 flex flex-col gap-2">
                {select(t.base, sizes, x.tierId, (id) => id && setTier(i, { tierId: id }))}
                {!!fillings.length && select(t.filling, fillings, x.fillingId, (id) => setTier(i, { fillingId: id }), t.noFilling)}
                {!!coatings.length && select(t.coating, coatings, x.coatingId, (id) => setTier(i, { coatingId: id }), t.noCoating)}
              </div>
            </li>
          ))}
        </ul>
        {cake.tiers.length < MAX_TIERS && fresh && (
          <button type="button" className="btn btn-ghost mt-3 w-full" onClick={() => setTiers([...cake.tiers, fresh])}>+ {t.addTier}</button>
        )}
      </section>

      {!!cake.tiers.length && (
        <>
          <section className="panel p-5">
            {!!decor.length && (
              <>
                <div className="flex items-baseline justify-between">
                  <h2 className="text-lg font-extrabold">{t.decor}</h2>
                  <span className="text-sm text-muted">{t.decorMax(MAX_DECOR)}</span>
                </div>
                <div className="mb-4 mt-3 grid grid-cols-2 gap-2">
                  {decor.map((d) => {
                    const on = cake.decorIds.includes(d.id);
                    return <PickCard key={d.id} it={d} active={on} disabled={!on && cake.decorIds.length >= MAX_DECOR}
                      onClick={() => onChange({ ...cake, decorIds: on ? cake.decorIds.filter((x) => x !== d.id) : [...cake.decorIds, d.id] })} />;
                  })}
                </div>
              </>
            )}
            <label className="field"><span>{t.inscription}</span>
              <input className="input" maxLength={MAX_INSCRIPTION} value={cake.inscription} placeholder={t.inscriptionPh} onChange={(e) => onChange({ ...cake, inscription: e.target.value })} />
            </label>
          </section>
          {!!boxes.length && (
            <section className="panel p-5">
              <h2 className="text-lg font-extrabold">{t.cakeBox}</h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[...boxes, null].map((b) => <PickCard key={b?.id ?? "none"} it={b} none={t.noBox} active={(b?.id ?? null) === cake.boxId} onClick={() => onChange({ ...cake, boxId: b?.id ?? null })} />)}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

export function ExtrasPicker({ extras, items, onChange }: { extras: Record<string, number>; items: CatalogItem[]; onChange: (e: Record<string, number>, full: boolean) => void }) {
  const t = useDict().builder;
  const groups = [{ title: t.toys, list: of(items, "toy") }, { title: t.balloons, list: of(items, "balloon") }].filter((g) => g.list.length);
  if (!groups.length) return null;
  const total = extrasCount({ flowers: {}, wrapperId: null, ribbonId: null, doubleLayer: false, extras });
  function set(id: string, n: number) {
    const want = Math.max(0, Math.min(MAX_EXTRA_EACH, Number.isFinite(n) ? n : 0));
    const next = Math.min(want, MAX_EXTRAS - (total - (extras[id] ?? 0)));
    const out = { ...extras, [id]: next };
    if (!next) delete out[id];
    onChange(out, next < want);
  }
  return (
    <section className="panel p-5">
      <h2 className="text-lg font-extrabold">{t.accessories}</h2>
      {groups.map((g) => (
        <div key={g.title} className="mt-3">
          <h3 className="text-sm font-semibold text-muted">{g.title}</h3>
          <ul className="divide-y divide-line">
            {g.list.map((i) => (
              <li key={i.id} className="flex items-center gap-3 py-3">
                <ItemThumb it={i} />
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-3 font-semibold leading-tight">{i.name}</div>
                  <div className="text-sm text-muted">{money(i.price)}</div>
                </div>
                <Stepper name={i.name} value={extras[i.id] ?? 0} onChange={(n) => set(i.id, n)} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
