"use client";

import { useActionState, useState, useTransition } from "react";
import { deleteItem, saveItem } from "@/app/actions/panel";
import { PhotoUpload } from "./PhotoUpload";
import { Notice } from "./ui";

export type PhotoState = { url: string | null; status: string; moderation: string; error: string | null } | null;
export type RowItem = { id: string; kind: "flower" | "wrapper" | "ribbon"; name: string; price: number; color: string; isActive: boolean; isStandard: boolean; photo: PhotoState };

export function PhotoBadge({ p }: { p: PhotoState }) {
  if (!p) return <span className="badge badge-muted">Нет фото</span>;
  if (p.status === "processing") return <span className="badge badge-work">Обрабатывается</span>;
  if (p.status === "failed") return <span className="badge badge-bad" title={p.error ?? ""}>Ошибка обработки</span>;
  if (p.moderation === "pending") return <span className="badge badge-work">На модерации</span>;
  if (p.moderation === "rejected") return <span className="badge badge-bad">Фото отклонено</span>;
  return <span className="badge badge-done">Фото на витрине</span>;
}

export function ItemRow({ shopId, it }: { shopId: string; it: RowItem }) {
  const [state, action, pending] = useActionState(saveItem, undefined);
  const [del, startDel] = useTransition();
  const [delErr, setDelErr] = useState<string | null>(null);
  return (
    <form action={action} className="grid grid-cols-[72px_1fr] gap-x-4 gap-y-3 border-b border-line py-4 last:border-0 md:grid-cols-[72px_1.4fr_110px_64px_auto]">
      <input type="hidden" name="shopId" value={shopId} />
      <input type="hidden" name="id" value={it.id} />
      <div className="row-span-2 md:row-span-1">
        {it.photo?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={it.photo.url} alt="" className="h-[72px] w-[72px] rounded-xl border border-line bg-[conic-gradient(#f1eff3_25%,#fff_0_50%,#f1eff3_0_75%,#fff_0)] bg-[length:16px_16px] object-contain p-1" />
        ) : (
          <span className="grid h-[72px] w-[72px] place-items-center rounded-xl border border-line" style={{ background: it.color }} aria-hidden />
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <input name="name" defaultValue={it.name} className="input input-sm font-semibold" aria-label="Название" required />
        <div className="flex flex-wrap items-center gap-2">
          {it.isStandard ? <span className="badge badge-muted">Стандартная, без фото</span> : <PhotoBadge p={it.photo} />}
          {!it.isStandard && <PhotoUpload shopId={shopId} target="item" targetId={it.id} label={it.photo ? "Заменить фото" : "Загрузить фото"} compact />}
        </div>
      </div>
      <label className="field"><span className="md:sr">Цена, ₸</span><input name="price" type="number" min={0} defaultValue={it.price} className="input input-sm" aria-label="Цена" required /></label>
      <label className="field"><span className="md:sr">Цвет</span><input name="color" type="color" defaultValue={it.color} className="h-9 w-14 cursor-pointer rounded-lg border border-line bg-paper p-1" aria-label="Основной цвет" /></label>
      <div className="col-span-2 flex flex-wrap items-center gap-2 md:col-span-1 md:justify-end">
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="isActive" defaultChecked={it.isActive} className="h-4 w-4 accent-[var(--color-berry)]" /> В продаже</label>
        <button className="btn btn-sm" disabled={pending}>{pending ? "…" : "Сохранить"}</button>
        {!it.isStandard && (
          <button type="button" className="btn btn-sm btn-danger" disabled={del} onClick={() => {
            if (!confirm(`Удалить «${it.name}»?`)) return;
            startDel(async () => { const r = await deleteItem(shopId, it.id); setDelErr(r?.error ?? null); });
          }}>Удалить</button>
        )}
      </div>
      {(state?.error || state?.ok || delErr) && (
        <div className="col-span-full">
          {state?.error && <Notice kind="err">{state.error}</Notice>}
          {delErr && <Notice kind="err">{delErr}</Notice>}
          {state?.ok && !state.error && <span className="text-sm font-semibold text-sage">{state.ok}</span>}
        </div>
      )}
    </form>
  );
}

export function AddItem({ shopId, kind, label }: { shopId: string; kind: RowItem["kind"]; label: string }) {
  const [state, action, pending] = useActionState(saveItem, undefined);
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>+ {label}</button>;
  return (
    <form action={async (fd) => { await action(fd); }} className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-mist p-4">
      <input type="hidden" name="shopId" value={shopId} />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="isActive" value="on" />
      <label className="field min-w-48 flex-1"><span>Название</span><input name="name" className="input" required /></label>
      <label className="field w-32"><span>Цена, ₸</span><input name="price" type="number" min={0} className="input" required /></label>
      <label className="field"><span>Цвет</span><input name="color" type="color" defaultValue="#c04a76" className="h-11 w-16 rounded-xl border border-line bg-paper p-1" /></label>
      <button className="btn" disabled={pending}>Добавить</button>
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Готово</button>
      {state?.error && <div className="w-full"><Notice kind="err">{state.error}</Notice></div>}
      {state?.ok && <div className="w-full text-sm font-semibold text-sage">{state.ok}. Загрузите фото в строке позиции.</div>}
    </form>
  );
}
