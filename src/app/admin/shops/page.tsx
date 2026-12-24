import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { shops, users } from "@/db/schema";
import { shopRatings } from "@/lib/queries";
import { planDate, PLANS, planState } from "@/lib/plans";
import { PageTitle } from "@/components/Shell";
import { CreateShopForm, ShopControls } from "@/components/AdminForms";

export const metadata = { title: "Магазины" };
const LABEL = { pending: ["На проверке", "work"], active: ["Опубликован", "done"], hidden: ["Скрыт", "bad"] } as const;

export default async function ShopsPage({ searchParams }: { searchParams: Promise<{ payout?: string }> }) {
  const missing = (await searchParams).payout === "missing";
  const list = await db.select({ s: shops, owner: users.email, ownerPhone: users.phone }).from(shops).leftJoin(users, eq(users.id, shops.ownerId))
    .where(missing ? and(eq(shops.status, "active"), eq(shops.payoutKaspiPhone, ""), eq(shops.payoutIban, "")) : undefined)
    .orderBy(asc(shops.status), asc(shops.name));
  const ratings = await shopRatings(list.map((x) => x.s.id));
  return (
    <>
      <PageTitle hint="Заявки «На проверке» нужно одобрить, чтобы магазин появился на витрине. «Скрыть» убирает магазин с витрины без удаления.">Магазины</PageTitle>
      <details className="panel mb-6 p-5">
        <summary className="cursor-pointer font-bold">+ Подключить магазин вручную</summary>
        <div className="mt-4"><CreateShopForm /></div>
        <p className="mt-2 text-sm text-muted">Магазины также подают заявку сами на странице «Стать партнёром» — такие заявки появляются со статусом «На проверке».</p>
      </details>
      <div className="mb-3 flex flex-wrap gap-2">
        <Link href="/admin/shops" className="chip" aria-pressed={!missing}>Все</Link>
        <Link href="/admin/shops?payout=missing" className="chip" aria-pressed={missing}>Без реквизитов</Link>
      </div>
      <section className="panel mt-6 overflow-x-auto p-2">
        <table className="table">
          <thead><tr><th>Магазин</th><th>Владелец</th><th>Рейтинг</th><th>Реквизиты</th><th>Тариф</th><th>Статус</th><th>Действия</th></tr></thead>
          <tbody>
            {list.map(({ s, owner, ownerPhone }) => {
              const r = ratings.get(s.id);
              const [label, tone] = LABEL[s.status];
              return (
                <tr key={s.id}>
                  <td><Link href={`/s/${s.slug}`} className="font-semibold hover:text-berry">{s.name}</Link><div className="text-xs text-muted">{s.address}</div></td>
                  <td>{owner ?? "—"}{ownerPhone && <div className="text-xs text-muted">{ownerPhone}</div>}</td>
                  <td>{r ? `${r.rating.toFixed(1)} (${r.reviews})` : "—"}</td>
                  <td className="text-sm">
                    {s.payoutKaspiPhone || s.payoutIban ? (
                      <>
                        {s.payoutKaspiPhone && <div>Kaspi: {s.payoutKaspiPhone}</div>}
                        {s.payoutIban && <div className="whitespace-nowrap">{s.payoutIban}{s.payoutBank && `, ${s.payoutBank}`}</div>}
                        {s.payoutRecipient && <div className="text-xs text-muted">{s.payoutRecipient}{s.payoutTaxId && ` · ИИН/БИН ${s.payoutTaxId}`}</div>}
                      </>
                    ) : <span className="badge badge-work">Не указаны</span>}
                  </td>
                  <td className="text-sm">
                    <div className="font-semibold">{PLANS[s.plan].title}</div>
                    {s.paidUntil && <div className={`whitespace-nowrap text-xs ${["grace", "expired"].includes(planState(s.paidUntil)) ? "text-danger" : "text-muted"}`}>до {planDate(s.paidUntil)}</div>}
                    {s.status === "active" && planState(s.paidUntil) === "expired" && <div className="text-xs text-danger">Скрыт: не оплачен</div>}
                  </td>
                  <td><span className={`badge badge-${tone}`}>{label}</span></td>
                  <td><ShopControls id={s.id} status={s.status} /></td>
                </tr>
              );
            })}
            {!list.length && <tr><td colSpan={7} className="py-8 text-center text-muted">{missing ? "У всех опубликованных магазинов есть реквизиты" : "Магазинов пока нет"}</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  );
}
