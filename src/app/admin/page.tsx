import Link from "next/link";
import { and, count, desc, eq, gte, sum } from "drizzle-orm";
import { db } from "@/db";
import { orders, shops, users } from "@/db/schema";
import { money, ORDER_STATUS } from "@/lib/format";
import { PageTitle, Stat } from "@/components/Shell";

export const metadata = { title: "Админ-панель" };

export default async function AdminHome() {
  const since = new Date(Date.now() - 30 * 864e5);
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const [[today], [month], [done], [activeShops], [customers], recent] = await Promise.all([
    db.select({ n: count() }).from(orders).where(gte(orders.createdAt, startOfDay)),
    db.select({ n: count(), s: sum(orders.total) }).from(orders).where(gte(orders.createdAt, since)),
    db.select({ s: sum(orders.total) }).from(orders).where(and(eq(orders.status, "completed"), gte(orders.createdAt, since))),
    db.select({ n: count() }).from(shops).where(eq(shops.status, "active")),
    db.select({ n: count() }).from(users).where(eq(users.role, "customer")),
    db.select({ o: orders, shop: shops.name }).from(orders).innerJoin(shops, eq(shops.id, orders.shopId)).orderBy(desc(orders.createdAt)).limit(10),
  ]);
  return (
    <>
      <PageTitle>Обзор</PageTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Заказов сегодня" value={today.n} />
        <Stat label="Заказов за 30 дней" value={month.n} />
        <Stat label="Сумма заказов, 30 дней" value={money(Number(month.s ?? 0))} />
        <Stat label="Выполнено, 30 дней" value={money(Number(done.s ?? 0))} hint="Основа для расчёта комиссии" />
        <Stat label="Магазинов / покупателей" value={`${activeShops.n} / ${customers.n}`} />
      </div>
      <section className="panel mt-6 overflow-x-auto p-2">
        <div className="flex items-center justify-between px-3 pt-3"><h2 className="font-extrabold">Последние заказы</h2><Link href="/admin/orders" className="link text-sm">Все заказы</Link></div>
        <table className="table mt-2">
          <thead><tr><th>№</th><th>Магазин</th><th>Получатель</th><th>Доставка</th><th>Сумма</th><th>Статус</th></tr></thead>
          <tbody>
            {recent.map(({ o, shop }) => {
              const st = ORDER_STATUS[o.status];
              return (
                <tr key={o.id}>
                  <td className="font-bold">{o.number}</td><td>{shop}</td><td>{o.recipientName}</td>
                  <td>{new Date(o.deliveryDate).toLocaleDateString("ru-RU")}, {o.deliveryTime}</td>
                  <td className="font-semibold">{money(o.total)}</td>
                  <td><span className={`badge badge-${st.tone}`}>{st.label}</span></td>
                </tr>
              );
            })}
            {!recent.length && <tr><td colSpan={6} className="py-8 text-center text-muted">Заказов пока нет</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  );
}
