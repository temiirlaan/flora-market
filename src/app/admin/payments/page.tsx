import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { planPayments, shops, users } from "@/db/schema";
import { money, PLAN_PAYMENT_STATUS } from "@/lib/format";
import { planDate, PLANS } from "@/lib/plans";
import { PageTitle } from "@/components/Shell";
import { PlanPaymentButtons } from "@/components/AdminForms";

export const metadata = { title: "Оплата тарифов" };

export default async function PaymentsPage() {
  const list = await db.select({ p: planPayments, shop: shops.name, slug: shops.slug, owner: users.email, phone: shops.phone })
    .from(planPayments).innerJoin(shops, eq(shops.id, planPayments.shopId)).leftJoin(users, eq(users.id, shops.ownerId))
    .orderBy(sql`${planPayments.status} <> 'pending'`, desc(planPayments.createdAt)).limit(200);
  return (
    <>
      <PageTitle hint="Магазин нажимает «Я оплатил» после перевода. Проверьте, что деньги пришли, и подтвердите: тариф продлится на 30 дней.">Оплата тарифов</PageTitle>
      <section className="panel overflow-x-auto p-2">
        <table className="table">
          <thead><tr><th>Дата</th><th>Магазин</th><th>Тариф</th><th>Сумма</th><th>Статус</th><th>Действует до</th><th>Действия</th></tr></thead>
          <tbody>
            {list.map(({ p, shop, slug, owner, phone }) => (
              <tr key={p.id}>
                <td className="whitespace-nowrap">{planDate(p.createdAt)}</td>
                <td><Link href={`/s/${slug}`} className="font-semibold hover:text-berry">{shop}</Link><div className="text-xs text-muted">{[owner, phone].filter(Boolean).join(" · ")}</div></td>
                <td>{PLANS[p.plan].title}</td>
                <td className="whitespace-nowrap font-semibold">{money(p.amount)}</td>
                <td><span className={`badge badge-${PLAN_PAYMENT_STATUS[p.status].tone}`}>{PLAN_PAYMENT_STATUS[p.status].label}</span></td>
                <td>{p.paidUntil ? planDate(p.paidUntil) : "—"}</td>
                <td>{p.status === "pending" && <PlanPaymentButtons id={p.id} />}</td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan={7} className="py-8 text-center text-muted">Оплат пока нет</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  );
}
