import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, shops, supportMessages, supportTickets, users } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { DICTS } from "@/lib/i18n/dict";
import { PageTitle } from "@/components/Shell";
import { OrderCard } from "@/components/OrderCard";
import { CloseTicketButton, ReplyForm } from "@/components/SupportForms";
import { TICKET_TONE, TicketThread } from "@/components/TicketThread";

export const metadata = { title: "Обращение" };
const tt = DICTS.ru.tickets;

export default async function AdminTicket({ params }: { params: Promise<{ number: string }> }) {
  const n = Number((await params).number);
  if (!Number.isInteger(n)) notFound();
  const tk = await db.query.supportTickets.findFirst({ where: eq(supportTickets.number, n) });
  if (!tk) notFound();
  const [msgs, [customer], ord, me] = await Promise.all([
    db.select().from(supportMessages).where(eq(supportMessages.ticketId, tk.id)).orderBy(asc(supportMessages.createdAt)),
    db.select({ name: users.name, email: users.email, phone: users.phone }).from(users).where(eq(users.id, tk.customerId)),
    tk.orderId ? db.select({ o: orders, shopName: shops.name }).from(orders).innerJoin(shops, eq(shops.id, orders.shopId)).where(eq(orders.id, tk.orderId)) : Promise.resolve([]),
    getUser(),
  ]);
  const its = ord[0] ? await db.select().from(orderItems).where(inArray(orderItems.orderId, [ord[0].o.id])) : [];
  return (
    <>
      <nav className="mb-2 text-sm text-muted"><Link href="/admin/support" className="hover:text-ink">← Все обращения</Link></nav>
      <PageTitle actions={tk.status !== "closed" ? <CloseTicketButton ticketId={tk.id} label="Закрыть обращение" /> : undefined}
        hint={`${customer?.name ?? ""} · ${customer?.email ?? ""}${customer?.phone ? ` · ${customer.phone}` : ""} · ${tt.topics[tk.topic]}`}>
        <span className="flex items-center gap-3">Обращение №{tk.number} <span className={`badge badge-${TICKET_TONE[tk.status]}`}>{tt.statuses[tk.status]}</span></span>
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <section className="flex flex-col gap-4">
          <div className="panel p-5"><TicketThread messages={msgs} you="Покупатель" staff="Поддержка" locale="ru-RU" staffView /></div>
          {tk.status !== "closed"
            ? <ReplyForm ticketId={tk.id} labels={{ reply: "Ответить покупателю", placeholder: "Ответ покупателю. Он увидит его в разделе «Поддержка»." }} />
            : <p className="text-muted">Обращение закрыто.</p>}
        </section>
        <section>
          <h2 className="mb-3 font-extrabold">Заказ</h2>
          {ord[0] ? <OrderCard o={ord[0].o} shopName={ord[0].shopName} items={its} shopId={ord[0].o.shopId} admin={me?.role === "admin"} /> : <p className="text-muted">Обращение не привязано к заказу.</p>}
        </section>
      </div>
    </>
  );
}
