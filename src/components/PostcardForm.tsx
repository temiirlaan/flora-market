"use client";

import { useActionState, useState, useTransition } from "react";
import { deletePostcard, savePostcard } from "@/app/actions/panel";
import { PhotoUpload } from "./PhotoUpload";
import { PhotoBadge, type PhotoState } from "./CatalogForms";
import { Notice } from "./ui";

export type PostcardRow = { id: string; name: string; price: number; isActive: boolean; photo: PhotoState };

export function PostcardForm({ shopId, p, onDone }: { shopId: string; p?: PostcardRow; onDone?: () => void }) {
  const [state, action, pending] = useActionState(async (_: unknown, fd: FormData) => {
    const r = await savePostcard(undefined, fd);
    if (r?.ok && !p) onDone?.();
    return r;
  }, undefined);
  const [del, startDel] = useTransition();
  return (
    <form action={action} className="panel grid gap-4 p-5 sm:grid-cols-[140px_1fr]">
      <input type="hidden" name="shopId" value={shopId} />
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="flex flex-col gap-2">
        <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-xl border border-line bg-mist text-3xl" aria-hidden>
          {p?.photo?.url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={p.photo.url} alt="" className="h-full w-full object-cover" />
            : "✉"}
        </div>
        {p ? (
          <>
            <PhotoBadge p={p.photo} />
            <PhotoUpload shopId={shopId} target="postcard" targetId={p.id} label={p.photo ? "Заменить фото" : "Загрузить фото"} compact />
          </>
        ) : <span className="text-xs text-muted">Фото можно загрузить после сохранения.</span>}
      </div>
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <label className="field"><span>Название</span><input name="name" defaultValue={p?.name} className="input" required placeholder="Мини-открытка «С любовью»" /></label>
          <label className="field"><span>Цена, ₸ (0 — бесплатно)</span><input name="price" type="number" min={0} defaultValue={p?.price ?? 0} className="input" required /></label>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" name="isActive" defaultChecked={p?.isActive ?? true} className="accent-berry" /> Показывать покупателям
        </label>
        {state?.error && <Notice kind="err">{state.error}</Notice>}
        {state?.ok && <Notice kind="ok">{state.ok}</Notice>}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-sm" disabled={pending}>{p ? "Сохранить" : "Добавить открытку"}</button>
          {p && <button type="button" className="btn btn-danger btn-sm" disabled={del} onClick={() => startDel(async () => { await deletePostcard(shopId, p.id); })}>Удалить</button>}
        </div>
      </div>
    </form>
  );
}

export function NewPostcard({ shopId }: { shopId: string }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  if (!open) return <button type="button" className="btn btn-sage" onClick={() => setOpen(true)}>+ Добавить открытку</button>;
  return <PostcardForm key={key} shopId={shopId} onDone={() => { setKey((k) => k + 1); setOpen(false); }} />;
}
