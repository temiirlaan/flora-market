import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, reviews, shops } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { money, ORDER_STATUS, PAYMENT_METHODS, plural } from "@/lib/format";
import { fileUrl } from "@/lib/storage";
import { Empty, Notice } from "@/components/ui";
import { CancelOrderButton, ReviewForm } from "@/components/AccountActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Мои заказы" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ placed?: string }> }) {
  const user = await requireRole("customer");
  const { placed } = await searchParams;
  const list = await db.select({ o: orders, shopName: shops.name, shopSlug: shops.slug }).from(orders)
    .innerJoin(shops, eq(shops.id, orders.shopId)).where(eq(orders.customerId, user.id)).orderBy(desc(orders.createdAt)).limit(50);
  const ids = list.map((x) => x.o.id);
  const [its, revs] = ids.length
    ? await Promise.all([
        db.select().from(orderItems).where(inArray(orderItems.orderId, ids)),
        db.select({ orderId: reviews.orderId, rating: reviews.rating }).from(reviews).where(inArray(reviews.orderId, ids)),
      ])
    : [[], []];
  const n = Number(placed ?? 0);
  type Row = (typeof list)[number];
  const isActive = (r: Row) => ["new", "accepted", "in_progress", "delivering"].includes(r.o.status);
  const active = list.filter(isActive);
  const history = list.filter((r) => !isActive(r));

  return (
    <div className="wrap py-8">
      <h1 className="text-3xl font-extrabold">Мои заказы</h1>
      <p className="mt-1 text-muted">{user.name} · {user.email}</p>
      {n > 0 && <div className="mt-4"><Notice kind="ok">{n > 1 ? `Заказ отправлен в ${n} ${plural(n, "магазин", "магазина", "магазинов")}.` : "Заказ отправлен в магазин."} Статус обновится, когда магазин его примет.</Notice></div>}
      <div className="mt-6 flex flex-col gap-4">
        {!list.length && <Empty title="Заказов пока нет" text="Соберите первый букет — он появится здесь со статусом доставки." action={{ href: "/c/flowers", label: "Выбрать магазин" }} />}
        {!!active.length && <h2 className="text-xl font-extrabold">Текущие</h2>}
        {active.map(renderOrder)}
        {!!history.length && <h2 className="mt-4 text-xl font-extrabold">История заказов</h2>}
        {history.map(renderOrder)}
      </div>
    </div>
  );

  function renderOrder({ o, shopName, shopSlug }: Row) {
    const st = ORDER_STATUS[o.status];
    const review = revs.find((r) => r.orderId === o.id);
    return (
      <article key={o.id} className="panel p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-extrabold">Заказ №{o.number}</h2>
          <span className={`badge badge-${st.tone}`}>{st.label}</span>
          <Link href={`/s/${shopSlug}`} className="ml-auto font-semibold hover:text-berry">{shopName}</Link>
        </div>
        <p className="mt-1 text-sm text-muted">Доставка {new Date(o.deliveryDate).toLocaleDateString("ru-RU")} · {o.deliveryTime} · {o.address}</p>
        {o.shopNote && <p className="notice notice-info mt-3">Магазин: {o.shopNote}</p>}
        <ul className="mt-4 divide-y divide-line">
          {its.filter((i) => i.orderId === o.id).map((i) => (
            <li key={i.id} className="flex gap-4 py-3">
              {i.previewPath
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={fileUrl(i.previewPath)!} alt="" className="h-24 w-20 flex-none rounded-xl bg-mist object-cover" />
                : <span className="h-24 w-20 flex-none rounded-xl bg-blush" />}
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3"><b>{i.title}{i.qty > 1 ? ` × ${i.qty}` : ""}</b><span className="font-semibold">{money(i.price * i.qty)}</span></div>
                <ul className="mt-1 text-sm text-muted">{i.lines.map((l) => <li key={l}>{l}</li>)}</ul>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <span className="text-lg font-extrabold">{money(o.total)}</span>
          <span className="text-sm text-muted">оплата {PAYMENT_METHODS[o.paymentMethod].short}</span>
          <div className="ml-auto">{o.status === "new" && <CancelOrderButton id={o.id} />}</div>
        </div>
        {o.status === "completed" && (review
          ? <p className="mt-3 text-sm text-muted">Ваша оценка: <span className="stars">{"★".repeat(review.rating)}</span></p>
          : <ReviewForm orderId={o.id} />)}
      </article>
    );
  }
}
