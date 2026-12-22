"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteBouquet, saveBouquet } from "@/app/actions/panel";
import { BouquetCanvas } from "./BouquetCanvas";
import { PhotoUpload } from "./PhotoUpload";
import { PhotoBadge, type PhotoState } from "./CatalogForms";
import { CakeEditor, emptyCake, ExtrasPicker } from "./BuilderParts";
import { Notice } from "./ui";
import { money } from "@/lib/format";
import { compositionPrice } from "@/lib/pricing";
import type { CatalogItem, Composition } from "@/lib/types";

export type BouquetRow = { id: string; name: string; description: string; price: number; isActive: boolean; composition: Composition; photo: PhotoState };

export function BouquetForm({ shopId, items, b, doubleLayerPrice, onDone }: { shopId: string; items: CatalogItem[]; b?: BouquetRow; doubleLayerPrice: number; onDone?: () => void }) {
  const [state, action, pending] = useActionState(async (s: unknown, fd: FormData) => {
    const r = await saveBouquet(undefined, fd);
    if (r?.ok && !b) onDone?.();
    return r;
  }, undefined);
  const [c, setC] = useState<Composition>(b?.composition ?? { flowers: {}, wrapperId: null, ribbonId: null, doubleLayer: false });
  const [del, startDel] = useTransition();
  const flowers = items.filter((i) => i.kind === "flower");
  const wrappers = items.filter((i) => i.kind === "wrapper");
  const ribbons = items.filter((i) => i.kind === "ribbon");
  const sellsCakes = items.some((i) => i.kind === "cake_tier");
  const calc = compositionPrice(c, items, doubleLayerPrice);

  return (
    <form action={action} className="panel grid gap-5 p-5 lg:grid-cols-[220px_1fr]">
      <input type="hidden" name="shopId" value={shopId} />
      {b && <input type="hidden" name="id" value={b.id} />}
      <div className="flex flex-col gap-2">
        <div className="overflow-hidden rounded-2xl border border-line bg-stage">
          {b?.photo?.url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={b.photo.url} alt="" className="aspect-[5/6] w-full object-cover" />
            : <BouquetCanvas composition={c} items={items} />}
        </div>
        {b ? (
          <>
            <PhotoBadge p={b.photo} />
            <PhotoUpload shopId={shopId} target="bouquet" targetId={b.id} label={b.photo ? "Заменить фото" : "Загрузить фото"} compact />
            {!b.photo && <span className="text-xs text-muted">Пока фото нет, покупатели видят эту картинку.</span>}
          </>
        ) : <span className="text-xs text-muted">Фото можно загрузить после сохранения.</span>}
      </div>
      <div className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
          <label className="field"><span>Название</span><input name="name" defaultValue={b?.name} className="input" required /></label>
          <label className="field"><span>Цена, ₸</span><input name="price" type="number" min={1} defaultValue={b?.price ?? ""} className="input" required /></label>
        </div>
        <label className="field"><span>Описание</span><input name="description" defaultValue={b?.description} className="input" maxLength={240} /></label>
        <input type="hidden" name="cake" value={JSON.stringify(c.cake ?? null)} />
        <input type="hidden" name="extras" value={JSON.stringify(c.extras ?? {})} />
        {sellsCakes && <CakeEditor cake={c.cake ?? emptyCake()} items={items} onChange={(cake) => setC({ ...c, cake: cake.tiers.length ? cake : null })} />}
        {!!flowers.length && <><fieldset>
          <legend className="text-[13px] font-semibold text-muted">Состав, шт.</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {flowers.map((f) => (
              <label key={f.id} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm">
                <span className="swatch" style={{ background: f.color }} />
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <input name={`f:${f.id}`} type="number" min={0} max={101} value={c.flowers[f.id] ?? 0} className="input input-sm w-16 text-center"
                  onChange={(e) => { const n = Math.max(0, Math.min(101, parseInt(e.target.value || "0", 10))); const fl = { ...c.flowers, [f.id]: n }; if (!n) delete fl[f.id]; setC({ ...c, flowers: fl }); }} />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="field"><span>Обёртка</span>
            <select name="wrapperId" className="select" value={c.wrapperId ?? ""} onChange={(e) => setC({ ...c, wrapperId: e.target.value || null, doubleLayer: e.target.value ? c.doubleLayer : false })}>
              <option value="">Без обёртки</option>
              {wrappers.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </label>
          <label className="field"><span>Лента</span>
            <select name="ribbonId" className="select" value={c.ribbonId ?? ""} onChange={(e) => setC({ ...c, ribbonId: e.target.value || null })}>
              <option value="">Без ленты</option>
              {ribbons.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </label>
          <label className="mt-6 flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" name="doubleLayer" checked={c.doubleLayer} disabled={!c.wrapperId} onChange={(e) => setC({ ...c, doubleLayer: e.target.checked })} className="h-4 w-4 accent-[var(--color-berry)]" />
            Двойной слой
          </label>
        </div></>}
        <ExtrasPicker extras={c.extras ?? {}} items={items} onChange={(extras) => setC({ ...c, extras })} />
        <p className="text-sm text-muted">По ценам каталога этот состав стоит {money(calc)}. Цену на витрине вы задаёте сами.</p>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="isActive" defaultChecked={b?.isActive ?? true} className="h-4 w-4 accent-[var(--color-berry)]" /> На витрине</label>
          <button className="btn" disabled={pending}>{pending ? "Сохраняем…" : b ? "Сохранить" : "Добавить на витрину"}</button>
          {b && <button type="button" className="btn btn-danger" disabled={del} onClick={() => { if (confirm(`Удалить «${b.name}»?`)) startDel(async () => { await deleteBouquet(shopId, b.id); }); }}>Удалить</button>}
          {!b && onDone && <button type="button" className="btn btn-ghost" onClick={onDone}>Отмена</button>}
        </div>
        {state?.error && <Notice kind="err">{state.error}</Notice>}
        {state?.ok && <span className="text-sm font-semibold text-sage">{state.ok}</span>}
      </div>
    </form>
  );
}

export function NewBouquet({ label, ...props }: { label: string; shopId: string; items: CatalogItem[]; doubleLayerPrice: number }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" className="btn" onClick={() => setOpen(true)}>+ {label}</button>;
  return <div className="w-full"><BouquetForm {...props} onDone={() => setOpen(false)} /></div>;
}
