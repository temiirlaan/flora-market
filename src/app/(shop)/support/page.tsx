import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, shops, supportTickets } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { supportWaLink } from "@/lib/site";
import { getDict } from "@/lib/i18n/server";
import { NewTicketForm } from "@/components/SupportForms";
import { TICKET_TONE } from "@/components/TicketThread";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getDict()).support.title };
}

export default async function SupportPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const [t, user, { order }] = await Promise.all([getDict(), getUser(), searchParams]);
  const s = t.support;
  const tt = t.tickets;
  const [myOrders, tickets] = user
    ? await Promise.all([
        db.select({ id: orders.id, number: orders.number, date: orders.deliveryDate, shop: shops.name }).from(orders)
          .innerJoin(shops, eq(shops.id, orders.shopId)).where(eq(orders.customerId, user.id)).orderBy(desc(orders.createdAt)).limit(30),
        db.select().from(supportTickets).where(eq(supportTickets.customerId, user.id)).orderBy(desc(supportTickets.updatedAt)).limit(50),
      ])
    : [[], []];
  const options = myOrders.map((o) => ({ id: o.id, label: tt.orderLabel(o.number, o.shop, new Date(o.date).toLocaleDateString(t.locale)) }));
  const orderNum = new Map(myOrders.map((o) => [o.id, o.number]));

  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">{s.title}</h1>
      <p className="mt-2 text-muted">{s.lead(t.contacts.hoursVal)}</p>

      <div className="mt-6">
        {user ? (
          <NewTicketForm orders={options} orderId={options.some((o) => o.id === order) ? order : undefined} />
        ) : (
          <div className="panel flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="max-w-md text-muted">{tt.loginToWrite}</p>
            <Link href="/login?next=%2Fsupport" className="btn">{t.menu.login}</Link>
          </div>
        )}
      </div>

      {user && (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold">{tt.mine}</h2>
          {tickets.length ? (
            <ul className="mt-4 flex flex-col gap-2">
              {tickets.map((k) => (
                <li key={k.id}>
                  <Link href={`/support/${k.number}`} className="panel flex flex-wrap items-center gap-3 p-4 hover:border-line-strong">
                    <b>{tt.ticket(k.number)}</b>
                    <span className="text-sm text-muted">{tt.topics[k.topic]}{k.orderId && orderNum.has(k.orderId) ? ` · №${orderNum.get(k.orderId)}` : ""}</span>
                    <span className={`badge badge-${TICKET_TONE[k.status]} ml-auto`}>{tt.statuses[k.status]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-muted">{tt.none}</p>}
        </section>
      )}

      <p className="mt-8 text-sm text-muted">
        {tt.orWa}: <a href={supportWaLink(t)} target="_blank" rel="noopener noreferrer" className="link">{t.contacts.writeWa}</a>
      </p>

      <h2 className="mt-10 text-xl font-extrabold">{s.faq}</h2>
      <div className="mt-4 flex flex-col gap-3">
        {s.faqList.map(([q, a]) => (
          <details key={q} className="panel group p-5">
            <summary className="cursor-pointer font-bold">{q}</summary>
            <p className="mt-2 text-muted">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
