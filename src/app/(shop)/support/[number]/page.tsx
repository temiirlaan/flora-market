import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, shops, supportMessages, supportTickets } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";
import { CloseTicketButton, ReplyForm } from "@/components/SupportForms";
import { TICKET_TONE, TicketThread } from "@/components/TicketThread";
import { Notice } from "@/components/ui";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ number: string }> }) {
  return { title: (await getDict()).tickets.ticket(Number((await params).number)) };
}

export default async function TicketPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ created?: string }> }) {
  const user = await requireRole("customer", "shop");
  const [{ number }, { created }, t] = await Promise.all([params, searchParams, getDict()]);
  const n = Number(number);
  if (!Number.isInteger(n)) notFound();
  const tk = await db.query.supportTickets.findFirst({ where: eq(supportTickets.number, n) });
  if (!tk || (tk.customerId !== user.id && user.role !== "admin")) notFound();
  const [msgs, ord] = await Promise.all([
    db.select().from(supportMessages).where(eq(supportMessages.ticketId, tk.id)).orderBy(asc(supportMessages.createdAt)),
    tk.orderId ? db.select({ number: orders.number, shop: shops.name, date: orders.deliveryDate }).from(orders).innerJoin(shops, eq(shops.id, orders.shopId)).where(eq(orders.id, tk.orderId)) : Promise.resolve([]),
  ]);
  const tt = t.tickets;
  return (
    <div className="wrap max-w-3xl py-8">
      <nav className="text-sm text-muted"><Link href="/support" className="hover:text-ink">{tt.all}</Link></nav>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{tt.ticket(tk.number)}</h1>
        <span className={`badge badge-${TICKET_TONE[tk.status]}`}>{tt.statuses[tk.status]}</span>
      </div>
      <p className="mt-1 text-sm text-muted">
        {tt.topics[tk.topic]}{ord[0] ? ` · ${tt.orderLabel(ord[0].number, ord[0].shop, new Date(ord[0].date).toLocaleDateString(t.locale))}` : ""}
      </p>
      {created && <div className="mt-4"><Notice kind="ok">{tt.created}</Notice></div>}
      <div className="panel mt-6 p-5"><TicketThread messages={msgs} you={tt.you} staff={tt.staff} locale={t.locale} /></div>
      {tk.status === "closed" ? (
        <p className="mt-4 text-muted">{tt.closedNote}</p>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <ReplyForm ticketId={tk.id} />
          <div><CloseTicketButton ticketId={tk.id} /></div>
        </div>
      )}
    </div>
  );
}
