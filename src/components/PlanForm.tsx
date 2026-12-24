"use client";

import { useActionState, useState } from "react";
import { requestPlanPayment } from "@/app/actions/panel";
import { money } from "@/lib/format";
import { DICTS } from "@/lib/i18n/dict";
import { PLAN_KEYS, PLANS, type PlanKey } from "@/lib/plans";
import { PlanInfo } from "./PlanCards";
import { Notice } from "./ui";

type Option = { until: string; hiddenBouquets: number; hidesPostcards: boolean };

export function PlanForm({ shopId, shopName, current, options, pay }: {
  shopId: string; shopName: string; current: PlanKey; options: Record<PlanKey, Option>;
  pay: { kaspiPhone: string; recipient: string; askLink: string };
}) {
  const [state, action, pending] = useActionState(requestPlanPayment, undefined);
  const [plan, setPlan] = useState<PlanKey>(current);
  const o = options[plan];
  return (
    <form action={action} className="panel flex flex-col gap-5 p-5">
      <input type="hidden" name="shopId" value={shopId} />
      <fieldset>
        <legend className="mb-3 text-lg font-extrabold">Продлить или сменить тариф</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {PLAN_KEYS.map((k) => (
            <label key={k} className={`cursor-pointer rounded-2xl border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-berry ${plan === k ? "border-berry bg-blush/40" : "border-line hover:border-line-strong"}`}>
              <input type="radio" name="plan" value={k} checked={plan === k} onChange={() => setPlan(k)} className="sr" aria-label={PLANS[k].title} />
              <PlanInfo plan={k} t={DICTS.ru.plans} />
              {k === current && <span className="badge badge-new mt-3">Ваш тариф</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="text-sm">
        <p>После подтверждения оплаты тариф «{PLANS[plan].title}» будет действовать до <b>{o.until}</b>.{plan !== current && " Оставшиеся дни пересчитаны по цене нового тарифа."}</p>
        {o.hiddenBouquets > 0 && <p className="mt-2 text-danger">В этот тариф не поместятся {o.hiddenBouquets} из ваших готовых наборов. Они останутся в кабинете, но покупатели их не увидят.</p>}
        {o.hidesPostcards && <p className="mt-2 text-danger">Ваши открытки останутся в кабинете, но покупатели их не увидят.</p>}
      </div>
      <div className="rounded-2xl bg-mist p-4 text-sm">
        <p className="font-bold">Как оплатить</p>
        {pay.kaspiPhone ? (
          <p className="mt-1">Переведите <b>{money(PLANS[plan].price)}</b> на Kaspi <b>{pay.kaspiPhone}</b>{pay.recipient && ` (${pay.recipient})`}. В комментарии укажите магазин: «{shopName}».</p>
        ) : (
          <p className="mt-1">Сумма: <b>{money(PLANS[plan].price)}</b>. <a href={pay.askLink} target="_blank" rel="noreferrer" className="link">Напишите нам в WhatsApp</a>, и мы пришлём реквизиты для перевода.</p>
        )}
        <p className="mt-1 text-muted">После перевода нажмите «Я оплатил». Администратор проверит поступление и продлит тариф.</p>
      </div>
      {state?.error && <Notice kind="err">{state.error}</Notice>}
      <button className="btn self-start" disabled={pending}>{pending ? "Отправляем…" : "Я оплатил"}</button>
    </form>
  );
}
