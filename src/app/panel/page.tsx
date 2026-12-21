import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { requireShop } from "@/lib/auth";
import { PageTitle } from "@/components/Shell";
import { OrderCard } from "@/components/OrderCard";
import { Empty } from "@/components/ui";

const TABS = {
  new: { label: "Новые", statuses: ["new"] },
  work: { label: "В работе", statuses: ["accepted", "in_progress", "delivering"] },
  done: { label: "Завершённые", statuses: ["completed", "rejected", "cancelled"] },
} as const;

export const metadata = { title: "Заказы" };

export default async function PanelOrders({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { user, shop } = await requireShop();
  const tab = ((await searchParams).tab ?? "new") as keyof typeof TABS;
  const t = TABS[tab] ?? TABS.new;
  const list = await db.select().from(orders)
    .where(and(eq(orders.shopId, shop.id), inArray(orders.status, [...t.statuses])))
    .orderBy(tab === "done" ? desc(orders.updatedAt) : orders.deliveryDate, orders.createdAt).limit(100);
  const its = list.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, list.map((o) => o.id))) : [];

  return (
    <>
      <PageTitle>Заказы</PageTitle>
      <div className="mb-5 flex gap-2">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((k) => (
          <Link key={k} href={`/panel?tab=${k}`} className="chip" aria-pressed={k === tab}>{TABS[k].label}</Link>
        ))}
      </div>
      <div className="flex flex-col gap-4">
        {list.map((o) => <OrderCard key={o.id} o={o} items={its.filter((i) => i.orderId === o.id)} shopId={shop.id} admin={user.role === "admin"} />)}
        {!list.length && <Empty title={tab === "new" ? "Новых заказов нет" : "Здесь пока пусто"} text={tab === "new" ? "Как только покупатель оформит заказ, он появится здесь с картинкой букета и составом." : undefined} />}
      </div>
    </>
  );
}
