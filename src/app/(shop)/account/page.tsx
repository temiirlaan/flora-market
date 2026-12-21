import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, reviews, shops } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { money, ORDER_STATUS } from "@/lib/format";
import { getDict } from "@/lib/i18n/server";
import { fileUrl } from "@/lib/storage";
import { Empty, Notice } from "@/components/ui";
import { CancelOrderButton, ReviewForm } from "@/components/AccountActions";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getDict()).account.title };
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ placed?: string }> }) {
  const user = await requireRole("customer");
  const [{ placed }, d] = await Promise.all([searchParams, getDict()]);
  const t = d.account;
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
      <h1 className="text-3xl font-extrabold">{t.title}</h1>
      <p className="mt-1 text-muted">{user.name} · {user.email}</p>
      {n > 0 && <div className="mt-4"><Notice kind="ok">{t.placed(n)} {t.placedHint}</Notice></div>}
      <div className="mt-6 flex flex-col gap-4">
        {!list.length && <Empty title={t.empty} text={t.emptyText} action={{ href: "/c/flowers", label: d.home.pickShop }} />}
        {!!active.length && <h2 className="text-xl font-extrabold">{t.current}</h2>}
        {active.map(renderOrder)}
        {!!history.length && <h2 className="mt-4 text-xl font-extrabold">{t.history}</h2>}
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
          <h2 className="text-lg font-extrabold">{t.order(o.number)}</h2>
          <span className={`badge badge-${st.tone}`}>{d.status[o.status]}</span>
          <Link href={`/s/${shopSlug}`} className="ml-auto font-semibold hover:text-berry">{shopName}</Link>
        </div>
        <p className="mt-1 text-sm text-muted">{t.delivery} {new Date(o.deliveryDate).toLocaleDateString(d.locale)} · {o.deliveryTime} · {o.address}</p>
        {o.shopNote && <p className="notice notice-info mt-3">{t.shopNote} {o.shopNote}</p>}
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
          {o.postcardName && (
            <li className="flex gap-4 py-3">
              <span className="grid h-24 w-20 flex-none place-items-center rounded-xl bg-blush text-2xl" aria-hidden>✉</span>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3"><b>{d.checkout.postcard}: {o.postcardName}</b><span className="font-semibold">{o.postcardPrice ? money(o.postcardPrice) : d.checkout.postcardFree}</span></div>
                {o.postcardText && <p className="mt-1 whitespace-pre-line text-sm italic text-muted">«{o.postcardText}»</p>}
              </div>
            </li>
          )}
        </ul>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <span className="text-lg font-extrabold">{money(o.total)}</span>
          <span className="text-sm text-muted">{t.payment} {d.payMethod[o.paymentMethod][1]}</span>
          <div className="ml-auto flex items-center gap-2">
            <Link href={`/support?order=${o.id}`} className="btn btn-ghost btn-sm">{d.tickets.help}</Link>
            {o.status === "new" && <CancelOrderButton id={o.id} />}
          </div>
        </div>
        {o.status === "completed" && (review
          ? <p className="mt-3 text-sm text-muted">{t.yourRating} <span className="stars">{"★".repeat(review.rating)}</span></p>
          : <ReviewForm orderId={o.id} />)}
      </article>
    );
  }
}
