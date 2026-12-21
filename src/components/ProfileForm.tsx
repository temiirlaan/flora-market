"use client";

import { useActionState } from "react";
import { saveProfile } from "@/app/actions/panel";
import { Notice } from "./ui";

type S = { id: string; name: string; description: string; address: string; phone: string; accent: string; doubleLayerPrice: number };

export function ProfileForm({ shop }: { shop: S }) {
  const [state, action, pending] = useActionState(saveProfile, undefined);
  return (
    <form action={action} className="panel grid gap-4 p-5 sm:grid-cols-2">
      <input type="hidden" name="shopId" value={shop.id} />
      <label className="field sm:col-span-2"><span>Название</span><input name="name" defaultValue={shop.name} className="input" required /></label>
      <label className="field sm:col-span-2"><span>Описание для покупателей</span><textarea name="description" defaultValue={shop.description} className="textarea" maxLength={400} /></label>
      <label className="field"><span>Адрес</span><input name="address" defaultValue={shop.address} className="input" required /></label>
      <label className="field"><span>Телефон</span><input name="phone" defaultValue={shop.phone} className="input" required /></label>
      <label className="field"><span>Фирменный цвет</span><input name="accent" type="color" defaultValue={shop.accent} className="h-11 w-20 rounded-xl border border-line bg-paper p-1" /></label>
      <label className="field"><span>Надбавка за двойной слой, ₸</span><input name="doubleLayerPrice" type="number" min={0} defaultValue={shop.doubleLayerPrice} className="input" required /></label>
      {state?.error && <div className="sm:col-span-2"><Notice kind="err">{state.error}</Notice></div>}
      {state?.ok && <div className="sm:col-span-2"><Notice kind="ok">{state.ok}</Notice></div>}
      <button className="btn sm:col-span-2 sm:justify-self-start" disabled={pending}>{pending ? "Сохраняем…" : "Сохранить"}</button>
    </form>
  );
}
