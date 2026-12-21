"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, partnerAction, registerAction } from "@/app/actions/auth";
import { Notice } from "./ui";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field"><span>Почта</span><input name="email" type="email" className="input" required autoComplete="email" /></label>
      <label className="field"><span>Пароль</span><input name="password" type="password" className="input" required autoComplete="current-password" /></label>
      {state?.error && <Notice kind="err">{state.error}</Notice>}
      <button className="btn btn-lg" disabled={pending}>{pending ? "Входим…" : "Войти"}</button>
      <p className="text-center text-sm text-muted">Нет аккаунта? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">Зарегистрироваться</Link></p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(registerAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field"><span>Имя</span><input name="name" className="input" required autoComplete="given-name" /></label>
      <label className="field"><span>Телефон</span><input name="phone" className="input" required inputMode="tel" placeholder="+7 700 000 00 00" autoComplete="tel" /></label>
      <label className="field"><span>Почта</span><input name="email" type="email" className="input" required autoComplete="email" /></label>
      <label className="field"><span>Пароль</span><input name="password" type="password" className="input" required minLength={8} autoComplete="new-password" /></label>
      {state?.error && <Notice kind="err">{state.error}</Notice>}
      <button className="btn btn-lg" disabled={pending}>{pending ? "Создаём…" : "Создать аккаунт"}</button>
      <p className="text-center text-sm text-muted">Уже есть аккаунт? <Link href="/login" className="link">Войти</Link></p>
    </form>
  );
}

export function PartnerForm() {
  const [state, action, pending] = useActionState(partnerAction, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="field sm:col-span-2"><span>Название магазина</span><input name="shopName" className="input" required /></label>
      <label className="field sm:col-span-2"><span>Адрес магазина</span><input name="address" className="input" required placeholder="Алматы, улица, дом" /></label>
      <label className="field"><span>Ваше имя</span><input name="name" className="input" required /></label>
      <label className="field"><span>Телефон</span><input name="phone" className="input" required inputMode="tel" placeholder="+7 700 000 00 00" /></label>
      <label className="field"><span>Почта для входа</span><input name="email" type="email" className="input" required /></label>
      <label className="field"><span>Пароль</span><input name="password" type="password" className="input" required minLength={8} /></label>
      {state?.error && <div className="sm:col-span-2"><Notice kind="err">{state.error}</Notice></div>}
      <button className="btn btn-lg sm:col-span-2" disabled={pending}>{pending ? "Отправляем…" : "Подать заявку"}</button>
    </form>
  );
}
