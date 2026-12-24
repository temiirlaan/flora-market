"use client";

import { useActionState, useState, useTransition } from "react";
import { createShop, createUser, decidePlanPayment, moderatePhoto, openShopCabinet, resetPassword, setShopStatus, updateUser } from "@/app/actions/admin";
import { Notice } from "./ui";

const ROLE_LABEL = { admin: "Администратор", shop: "Магазин", customer: "Покупатель" } as const;

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUser, undefined);
  return (
    <form action={action} className="panel grid gap-3 p-5 md:grid-cols-[1fr_1fr_1fr_1fr_160px_auto] md:items-end">
      <label className="field"><span>Имя</span><input name="name" className="input" required /></label>
      <label className="field"><span>Почта (логин)</span><input name="email" type="email" className="input" required /></label>
      <label className="field"><span>Телефон</span><input name="phone" className="input" /></label>
      <label className="field"><span>Пароль</span><input name="password" type="text" className="input" required minLength={8} autoComplete="new-password" /></label>
      <label className="field"><span>Роль</span>
        <select name="role" className="select" defaultValue="customer">
          {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <button className="btn" disabled={pending}>Создать</button>
      {state?.error && <div className="md:col-span-6"><Notice kind="err">{state.error}</Notice></div>}
      {state?.ok && <div className="md:col-span-6"><Notice kind="ok">{state.ok}</Notice></div>}
    </form>
  );
}

export function UserControls({ id, role, isBlocked, self }: { id: string; role: keyof typeof ROLE_LABEL; isBlocked: boolean; self: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ error?: string; ok?: string } | undefined>();
  const [pw, setPw] = useState<string | null>(null);
  if (self) return <span className="text-sm text-muted">Это вы</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select className="select input-sm w-40" defaultValue={role} disabled={pending} aria-label="Роль"
        onChange={(e) => start(async () => setMsg(await updateUser(id, { role: e.target.value })))}>
        {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <button type="button" className={`btn btn-sm ${isBlocked ? "btn-ghost" : "btn-danger"}`} disabled={pending}
        onClick={() => start(async () => setMsg(await updateUser(id, { isBlocked: !isBlocked })))}>{isBlocked ? "Разблокировать" : "Заблокировать"}</button>
      {pw === null ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPw("")}>Новый пароль</button>
      ) : (
        <span className="flex gap-1">
          <input className="input input-sm w-36" placeholder="мин. 8 символов" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Новый пароль" />
          <button type="button" className="btn btn-sm" disabled={pending} onClick={() => start(async () => { const r = await resetPassword(id, pw); setMsg(r); if (r?.ok) setPw(null); })}>OK</button>
        </span>
      )}
      {msg?.error && <span className="text-xs text-danger">{msg.error}</span>}
      {msg?.ok && <span className="text-xs text-sage">{msg.ok}</span>}
    </div>
  );
}

export function CreateShopForm() {
  const [state, action, pending] = useActionState(createShop, undefined);
  return (
    <form action={action} className="panel grid gap-3 p-5 md:grid-cols-[1fr_1fr_1fr_170px_auto] md:items-end">
      <label className="field"><span>Название</span><input name="name" className="input" required /></label>
      <label className="field"><span>Почта владельца</span><input name="ownerEmail" type="email" className="input" required /></label>
      <label className="field"><span>Адрес</span><input name="address" className="input" required /></label>
      <label className="field"><span>Раздел</span><select name="category" className="select"><option value="flowers">Цветочные</option><option value="cakes">Кондитерские</option></select></label>
      <button className="btn" disabled={pending}>Создать магазин</button>
      {state?.error && <div className="md:col-span-5"><Notice kind="err">{state.error}</Notice></div>}
      {state?.ok && <div className="md:col-span-5"><Notice kind="ok">{state.ok}</Notice></div>}
    </form>
  );
}

export function ShopControls({ id, status }: { id: string; status: "pending" | "active" | "hidden" }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "active" && <button type="button" className="btn btn-sm btn-sage" disabled={pending} onClick={() => start(async () => { await setShopStatus(id, "active"); })}>{status === "pending" ? "Одобрить" : "Опубликовать"}</button>}
      {status === "active" && <button type="button" className="btn btn-sm btn-danger" disabled={pending} onClick={() => start(async () => { await setShopStatus(id, "hidden"); })}>Скрыть</button>}
      <button type="button" className="btn btn-sm btn-ghost" disabled={pending} onClick={() => start(() => openShopCabinet(id))}>Открыть кабинет</button>
    </div>
  );
}

export function ModerationButtons({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-2">
      <button type="button" className="btn btn-sm btn-sage flex-1" disabled={pending} onClick={() => start(async () => { await moderatePhoto(id, "approved"); })}>Одобрить</button>
      <button type="button" className="btn btn-sm btn-danger flex-1" disabled={pending} onClick={() => start(async () => { await moderatePhoto(id, "rejected"); })}>Отклонить</button>
    </div>
  );
}

export function PlanPaymentButtons({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const decide = (d: "confirmed" | "rejected") => start(async () => setError((await decidePlanPayment(id, d))?.error));
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn btn-sm btn-sage" disabled={pending} onClick={() => decide("confirmed")}>Подтвердить</button>
      <button type="button" className="btn btn-sm btn-danger" disabled={pending} onClick={() => decide("rejected")}>Отклонить</button>
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
}
