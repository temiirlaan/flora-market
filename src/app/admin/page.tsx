import Link from "next/link";
import { and, count, desc, eq, gte, lt, sum } from "drizzle-orm";
import { db } from "@/db";
import { orders, photos, planPayments, shops, supportTickets, users } from "@/db/schema";
import { money, ORDER_STATUS, PAYMENT_METHODS } from "@/lib/format";
import { PageTitle, Stat } from "@/components/Shell";
import { AdminIcon } from "@/components/AdminIcons";

export const metadata = { title: "Админ-панель" };

export default async function AdminHome() {
  const since = new Date(Date.now() - 30 * 864e5);
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  const staleSince = new Date(Date.now() - 30 * 60e3);
  const [[pendingShops], [pendingPhotos], [staleOrders], [noPayout], [openTickets], [planPaid]] = await Promise.all([
    db.select({ n: count() }).from(shops).where(eq(shops.status, "pending")),
    db.select({ n: count() }).from(photos).where(and(eq(photos.moderation, "pending"), eq(photos.status, "ready"))),
    db.select({ n: count() }).from(orders).where(and(eq(orders.status, "new"), lt(orders.createdAt, staleSince))),
    db.select({ n: count() }).from(shops).where(and(eq(shops.status, "active"), eq(shops.payoutKaspiPhone, ""), eq(shops.payoutIban, ""))),
    db.select({ n: count() }).from(supportTickets).where(eq(supportTickets.status, "open")),
    db.select({ n: count() }).from(planPayments).where(eq(planPayments.status, "pending")),
  ]);
  const todo = [
    { n: Number(openTickets.n), icon: AdminIcon.support, title: "Обращения без ответа", text: "Покупатели ждут ответа поддержки", href: "/admin/support", cta: "Ответить" },
    { n: Number(pendingShops.n), icon: AdminIcon.shop, title: "Заявки магазинов", text: "Проверьте и опубликуйте магазин", href: "/admin/shops", cta: "К магазинам" },
    { n: Number(planPaid.n), icon: AdminIcon.money, title: "Оплаты тарифов", text: "Магазины сообщили о переводе, проверьте поступление", href: "/admin/payments", cta: "Проверить оплаты" },
    { n: Number(pendingPhotos.n), icon: AdminIcon.photo, title: "Фото на модерации", text: "Одобрите, чтобы фото появились в конструкторе", href: "/admin/moderation", cta: "Проверить фото" },
    { n: Number(staleOrders.n), icon: AdminIcon.clock, title: "Заказы ждут магазин", text: "Новые заказы, не принятые больше 30 минут", href: "/admin/orders?status=new", cta: "Открыть заказы" },
    { n: Number(noPayout.n), icon: AdminIcon.card, title: "Нет реквизитов", text: "Опубликованные магазины без Kaspi и IBAN", href: "/admin/shops?payout=missing", cta: "Кому напомнить" },
  ].filter((t) => t.n > 0);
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
      <PageTitle hint="Что требует вашего внимания и как идут продажи за последние 30 дней.">Обзор</PageTitle>
      <section aria-labelledby="todo" className="mb-6">
        <h2 id="todo" className="mb-3 font-extrabold">Требует внимания</h2>
        {todo.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {todo.map((t) => (
              <Link key={t.title} href={t.href} className="panel flex flex-col gap-3 border-butter bg-amber-soft/40 p-5 transition-colors hover:border-amber">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-butter text-ink">{t.icon}</span>
                  <span className="font-display text-2xl font-semibold">{t.n}</span>
                </div>
                <div>
                  <div className="font-bold">{t.title}</div>
                  <div className="text-sm text-muted">{t.text}</div>
                </div>
                <span className="link mt-auto text-sm">{t.cta} →</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="notice notice-ok flex items-center gap-2">{AdminIcon.check} Всё в порядке: новых заявок, фото и зависших заказов нет.</p>
        )}
      </section>
      <h2 className="mb-3 font-extrabold">Продажи</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat icon={AdminIcon.today} label="Заказов сегодня" value={today.n} />
        <Stat icon={AdminIcon.orders} label="Заказов за 30 дней" value={month.n} />
        <Stat icon={AdminIcon.money} label="Сумма заказов, 30 дней" value={money(Number(month.s ?? 0))} />
        <Stat icon={AdminIcon.check} label="Выполнено, 30 дней" value={money(Number(done.s ?? 0))} hint="Основа для расчёта комиссии" />
        <Stat icon={AdminIcon.users} label="Магазинов / покупателей" value={`${activeShops.n} / ${customers.n}`} />
      </div>
      <section className="panel mt-6 overflow-x-auto p-2">
        <div className="flex items-center justify-between px-3 pt-3"><h2 className="font-extrabold">Последние заказы</h2><Link href="/admin/orders" className="link text-sm">Все заказы</Link></div>
        <table className="table mt-2">
          <thead><tr><th>№</th><th>Магазин</th><th>Получатель</th><th>Доставка</th><th>Сумма</th><th>Оплата</th><th>Статус</th></tr></thead>
          <tbody>
            {recent.map(({ o, shop }) => {
              const st = ORDER_STATUS[o.status];
              return (
                <tr key={o.id}>
                  <td className="font-bold">{o.number}</td><td>{shop}</td><td>{o.recipientName}</td>
                  <td>{new Date(o.deliveryDate).toLocaleDateString("ru-RU")}, {o.deliveryTime}</td>
                  <td className="font-semibold">{money(o.total)}</td>
                  <td className="text-muted">{PAYMENT_METHODS[o.paymentMethod].short}</td>
                  <td><span className={`badge badge-${st.tone}`}>{st.label}</span></td>
                </tr>
              );
            })}
            {!recent.length && <tr><td colSpan={7} className="py-8 text-center text-muted">Заказов пока нет</td></tr>}
          </tbody>
        </table>
      </section>
    </>
  );
}
