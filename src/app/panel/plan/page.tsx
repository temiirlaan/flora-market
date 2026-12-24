import { and, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bouquets, planPayments, postcards } from "@/db/schema";
import { requireShop } from "@/lib/auth";
import { hasPaidPlan } from "@/lib/queries";
import { money, PLAN_PAYMENT_STATUS } from "@/lib/format";
import { nextPaidUntil, PLAN_KEYS, planDate, PLANS, planState, type PlanKey } from "@/lib/plans";
import { PLAN_PAYMENT, waLink } from "@/lib/site";
import { PageTitle } from "@/components/Shell";
import { PlanForm } from "@/components/PlanForm";

export const metadata = { title: "Тариф" };

export default async function PlanPage() {
  const { shop } = await requireShop();
  const [history, paid, [bq], [pc]] = await Promise.all([
    db.select().from(planPayments).where(eq(planPayments.shopId, shop.id)).orderBy(desc(planPayments.createdAt)).limit(24),
    hasPaidPlan(shop.id),
    db.select({ n: count() }).from(bouquets).where(and(eq(bouquets.shopId, shop.id), eq(bouquets.isActive, true))),
    db.select({ n: count() }).from(postcards).where(and(eq(postcards.shopId, shop.id), eq(postcards.isActive, true))),
  ]);
  const waiting = history.find((p) => p.status === "pending");
  const last = history[0];
  const expired = planState(shop.paidUntil) === "grace" || planState(shop.paidUntil) === "expired";
  const options = Object.fromEntries(PLAN_KEYS.map((k) => {
    const max = PLANS[k].maxBouquets;
    return [k, {
      until: planDate(nextPaidUntil(shop, k, !paid)),
      hiddenBouquets: max === null ? 0 : Math.max(0, bq.n - max),
      hidesPostcards: !PLANS[k].postcards && pc.n > 0,
    }];
  })) as Record<PlanKey, { until: string; hiddenBouquets: number; hidesPostcards: boolean }>;
  return (
    <>
      <PageTitle hint="От тарифа зависит, сколько готовых наборов видно на витрине, доступны ли открытки и где магазин стоит в каталоге.">Тариф</PageTitle>
      <div className="flex max-w-4xl flex-col gap-5">
        <section className="panel p-5">
          <div className="text-sm text-muted">Сейчас действует</div>
          <div className="mt-1 text-2xl font-extrabold">{PLANS[shop.plan].title}</div>
          <p className="mt-1 text-muted">
            {shop.status === "pending" && !shop.paidUntil ? "Бесплатный месяц начнётся, когда администратор одобрит магазин."
              : !shop.paidUntil ? "Срок не ограничен."
              : `${expired ? "Срок закончился" : paid ? "Оплачен до" : "Бесплатный месяц до"} ${planDate(shop.paidUntil)}.`}
          </p>
        </section>
        {waiting ? (
          <p className="notice notice-info">Проверяем оплату: тариф «{PLANS[waiting.plan].title}», {money(waiting.amount)}. Когда администратор подтвердит перевод, здесь появится новый срок.</p>
        ) : shop.status !== "pending" && (
          <>
            {last?.status === "rejected" && <p className="notice notice-err">Администратор не нашёл вашу последнюю оплату. Проверьте перевод и отправьте заявку ещё раз или напишите нам.</p>}
            <PlanForm shopId={shop.id} shopName={shop.name} current={shop.plan} options={options}
              pay={{ ...PLAN_PAYMENT, askLink: waLink(`Здравствуйте, хочу оплатить тариф магазина «${shop.name}». Пришлите, пожалуйста, реквизиты.`) }} />
          </>
        )}
        {!!history.length && (
          <section className="panel overflow-x-auto p-2">
            <h2 className="px-3 pt-3 font-extrabold">История оплат</h2>
            <table className="table mt-2">
              <thead><tr><th>Дата</th><th>Тариф</th><th>Сумма</th><th>Статус</th><th>Действует до</th></tr></thead>
              <tbody>
                {history.map((p) => (
                  <tr key={p.id}>
                    <td>{planDate(p.createdAt)}</td><td>{PLANS[p.plan].title}</td><td className="whitespace-nowrap font-semibold">{money(p.amount)}</td>
                    <td><span className={`badge badge-${PLAN_PAYMENT_STATUS[p.status].tone}`}>{PLAN_PAYMENT_STATUS[p.status].label}</span></td>
                    <td>{p.paidUntil ? planDate(p.paidUntil) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </>
  );
}
