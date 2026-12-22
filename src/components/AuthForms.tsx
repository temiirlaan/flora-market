"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, partnerAction, registerAction } from "@/app/actions/auth";
import { Notice } from "./ui";
import { useDict } from "@/lib/i18n/client";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  const t = useDict().auth;
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field"><span>{t.email}</span><input name="email" type="email" className="input" required autoComplete="email" /></label>
      <label className="field"><span>{t.password}</span><input name="password" type="password" className="input" required autoComplete="current-password" /></label>
      {state?.error && <Notice kind="err">{state.error}</Notice>}
      <button className="btn btn-lg" disabled={pending}>{pending ? t.signingIn : t.signIn}</button>
      <p className="text-center text-sm text-muted">{t.noAccount}<Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">{t.signUp}</Link></p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(registerAction, undefined);
  const t = useDict().auth;
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="field"><span>{t.name}</span><input name="name" className="input" required autoComplete="given-name" /></label>
      <label className="field"><span>{t.phone}</span><input name="phone" className="input" required inputMode="tel" placeholder="+7 700 000 00 00" autoComplete="tel" /></label>
      <label className="field"><span>{t.email}</span><input name="email" type="email" className="input" required autoComplete="email" /></label>
      <label className="field"><span>{t.password}</span><input name="password" type="password" className="input" required minLength={8} autoComplete="new-password" /></label>
      {state?.error && <Notice kind="err">{state.error}</Notice>}
      <button className="btn btn-lg" disabled={pending}>{pending ? t.creating : t.create}</button>
      <p className="text-center text-sm text-muted">{t.haveAccount}<Link href="/login" className="link">{t.signIn}</Link></p>
    </form>
  );
}

export function PartnerForm() {
  const [state, action, pending] = useActionState(partnerAction, undefined);
  const d = useDict();
  const t = d.auth;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="field sm:col-span-2"><span>{t.shopName}</span><input name="shopName" className="input" required /></label>
      <label className="field sm:col-span-2"><span>{t.shopKind}</span>
        <select name="category" className="select"><option value="flowers">{d.cat.flowers.title}</option><option value="cakes">{d.cat.cakes.title}</option></select>
      </label>
      <label className="field sm:col-span-2"><span>{t.shopAddress}</span><input name="address" className="input" required placeholder={t.shopAddressPh} /></label>
      <label className="field"><span>{t.yourName}</span><input name="name" className="input" required /></label>
      <label className="field"><span>{t.phone}</span><input name="phone" className="input" required inputMode="tel" placeholder="+7 700 000 00 00" /></label>
      <label className="field"><span>{t.loginEmail}</span><input name="email" type="email" className="input" required /></label>
      <label className="field"><span>{t.password}</span><input name="password" type="password" className="input" required minLength={8} /></label>
      {state?.error && <div className="sm:col-span-2"><Notice kind="err">{state.error}</Notice></div>}
      <button className="btn btn-lg sm:col-span-2" disabled={pending}>{pending ? t.sending : t.apply}</button>
    </form>
  );
}
