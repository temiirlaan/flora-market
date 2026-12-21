"use client";

import { useActionState } from "react";
import { savePayout } from "@/app/actions/panel";
import { Notice } from "./ui";

type S = { id: string; payoutKaspiPhone: string; payoutIban: string; payoutBank: string; payoutTaxId: string; payoutRecipient: string };

export function PayoutForm({ shop }: { shop: S }) {
  const [state, action, pending] = useActionState(savePayout, undefined);
  return (
    <form action={action} className="panel grid gap-4 p-5 sm:grid-cols-2">
      <input type="hidden" name="shopId" value={shop.id} />
      <h2 className="text-lg font-extrabold sm:col-span-2">Куда переводить деньги</h2>
      <label className="field"><span>Номер Kaspi Gold</span><input name="payoutKaspiPhone" defaultValue={shop.payoutKaspiPhone} className="input" inputMode="tel" placeholder="+7 707 000 00 00" /></label>
      <label className="field"><span>Получатель (ФИО или ИП / ТОО)</span><input name="payoutRecipient" defaultValue={shop.payoutRecipient} className="input" maxLength={120} placeholder="ИП Цветочная лавка" /></label>
      <label className="field"><span>IBAN (счёт в банке)</span><input name="payoutIban" defaultValue={shop.payoutIban} className="input" placeholder="KZ00 0000 0000 0000 0000" autoCapitalize="characters" /></label>
      <label className="field"><span>Банк</span><input name="payoutBank" defaultValue={shop.payoutBank} className="input" maxLength={80} placeholder="Kaspi Bank, Halyk Bank…" /></label>
      <label className="field"><span>ИИН или БИН</span><input name="payoutTaxId" defaultValue={shop.payoutTaxId} className="input" inputMode="numeric" maxLength={14} placeholder="12 цифр" /></label>
      <p className="self-end text-sm text-muted">Достаточно номера Kaspi или IBAN. Реквизиты видите только вы и администратор.</p>
      {state?.error && <div className="sm:col-span-2"><Notice kind="err">{state.error}</Notice></div>}
      {state?.ok && <div className="sm:col-span-2"><Notice kind="ok">{state.ok}</Notice></div>}
      <button className="btn sm:col-span-2 sm:justify-self-start" disabled={pending}>{pending ? "Сохраняем…" : "Сохранить реквизиты"}</button>
    </form>
  );
}
