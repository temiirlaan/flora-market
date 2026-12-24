import { PLAN_KEYS, PLANS, type PlanKey } from "@/lib/plans";
import { money } from "@/lib/format";
import type { Dict } from "@/lib/i18n/dict";

/** Содержимое карточки тарифа: название, цена и что входит. Общее для кабинета и страницы «Стать партнёром». */
export function PlanInfo({ plan, t }: { plan: PlanKey; t: Dict["plans"] }) {
  const p = PLANS[plan];
  const rows = [
    p.maxBouquets ? t.upTo(p.maxBouquets) : t.unlimited,
    ...(p.postcards ? [t.postcards] : []),
    t.place[plan],
  ];
  return (
    <>
      <span className="block font-bold">{t.names[plan]}</span>
      <span className="mt-1 block whitespace-nowrap text-xl font-extrabold">{money(p.price)}</span>
      <span className="block text-sm text-muted">{t.perMonth}</span>
      <span className="mt-3 block space-y-1.5 text-sm">
        {rows.map((r) => <span key={r} className="flex gap-2"><span className="text-sage" aria-hidden>✓</span>{r}</span>)}
      </span>
    </>
  );
}

export function PlanCards({ t }: { t: Dict["plans"] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
      {PLAN_KEYS.map((k) => <li key={k} className="panel p-4"><PlanInfo plan={k} t={t} /></li>)}
    </ul>
  );
}
