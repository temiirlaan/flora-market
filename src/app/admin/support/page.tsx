import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orders, supportTickets, users } from "@/db/schema";
import { DICTS } from "@/lib/i18n/dict";
import { PageTitle } from "@/components/Shell";
import { TICKET_TONE } from "@/components/TicketThread";
import { Empty } from "@/components/ui";

export const metadata = { title: "Поддержка" };
const tt = DICTS.ru.tickets;

export default async function AdminSupport({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const st = status === "all" || status === "answered" || status === "closed" ? status : "open";
  const list = await db.select({ k: supportTickets, name: users.name, email: users.email }).from(supportTickets)
    .innerJoin(users, eq(users.id, supportTickets.customerId))
    .where(st === "all" ? undefined : eq(supportTickets.status, st)).orderBy(desc(supportTickets.updatedAt)).limit(100);
  const ids = list.map((x) => x.k.orderId).filter((x): x is string => !!x);
  const nums = ids.length ? await db.select({ id: orders.id, number: orders.number }).from(orders).where(inArray(orders.id, ids)) : [];
  const num = new Map(nums.map((o) => [o.id, o.number]));
  const tabs = [["open", "Ждут ответа"], ["answered", "Есть ответ"], ["closed", "Закрытые"], ["all", "Все"]] as const;
  return (
    <>
      <PageTitle hint="Обращения покупателей. «Ждут ответа» — новые и те, где покупатель написал после вашего ответа.">Поддержка</PageTitle>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => <Link key={k} href={`/admin/support?status=${k}`} className="chip" aria-pressed={st === k}>{label}</Link>)}
      </div>
      {list.length ? (
        <section className="panel overflow-x-auto p-2">
          <table className="table">
            <thead><tr><th>№</th><th>Покупатель</th><th>Тема</th><th>Заказ</th><th>Обновлено</th><th>Статус</th></tr></thead>
            <tbody>
              {list.map(({ k, name, email }) => (
                <tr key={k.id}>
                  <td><Link href={`/admin/support/${k.number}`} className="font-bold hover:text-berry">{k.number}</Link></td>
                  <td>{name}<div className="text-xs text-muted">{email}</div></td>
                  <td>{tt.topics[k.topic]}</td>
                  <td>{k.orderId && num.has(k.orderId) ? <Link className="link" href={`/admin/orders`}>№{num.get(k.orderId)}</Link> : "—"}</td>
                  <td className="text-muted">{k.updatedAt.toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  <td><span className={`badge badge-${TICKET_TONE[k.status]}`}>{tt.statuses[k.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : <Empty title="Обращений нет" text={st === "open" ? "Все покупатели получили ответ." : undefined} />}
    </>
  );
}
