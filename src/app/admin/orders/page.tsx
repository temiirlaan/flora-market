import Link from "next/link";
import { and, desc, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, shops } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { ORDER_STATUS } from "@/lib/format";
import { PageTitle } from "@/components/Shell";
import { OrderCard } from "@/components/OrderCard";
import { Empty } from "@/components/ui";

export const metadata = { title: "Все заказы" };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; shop?: string }> }) {
  const { status, shop } = await searchParams;
  const user = await getUser();
  const conds: SQL[] = [];
  if (status && status in ORDER_STATUS) conds.push(eq(orders.status, status as "new"));
  if (shop && /^[0-9a-f-]{36}$/.test(shop)) conds.push(eq(orders.shopId, shop));
  const [list, shopList] = await Promise.all([
    db.select({ o: orders, shopName: shops.name }).from(orders).innerJoin(shops, eq(shops.id, orders.shopId))
      .where(conds.length ? and(...conds) : undefined).orderBy(desc(orders.createdAt)).limit(100),
    db.select({ id: shops.id, name: shops.name }).from(shops).orderBy(shops.name),
  ]);
  const its = list.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, list.map((x) => x.o.id))) : [];
  const q = (p: Record<string, string | undefined>) => "/admin/orders?" + new URLSearchParams(Object.entries({ status, shop, ...p }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <PageTitle hint="Заказы всех магазинов. Фильтруйте по статусу и магазину. Админ может менять статус любого заказа.">Все заказы</PageTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        <Link href={q({ status: undefined })} className="chip" aria-pressed={!status}>Все</Link>
        {Object.entries(ORDER_STATUS).map(([k, v]) => <Link key={k} href={q({ status: k })} className="chip" aria-pressed={status === k}>{v.label}</Link>)}
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        <Link href={q({ shop: undefined })} className="chip" aria-pressed={!shop}>Все магазины</Link>
        {shopList.map((s) => <Link key={s.id} href={q({ shop: s.id })} className="chip" aria-pressed={shop === s.id}>{s.name}</Link>)}
      </div>
      <div className="flex flex-col gap-4">
        {list.map(({ o, shopName }) => <OrderCard key={o.id} o={o} shopName={shopName} items={its.filter((i) => i.orderId === o.id)} shopId={o.shopId} admin={user?.role === "admin"} />)}
        {!list.length && <Empty title="Заказов с такими условиями нет" />}
      </div>
    </>
  );
}
