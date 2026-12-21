import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { shops, users } from "@/db/schema";
import { shopRatings } from "@/lib/queries";
import { PageTitle } from "@/components/Shell";
import { CreateShopForm, ShopControls } from "@/components/AdminForms";

export const metadata = { title: "Магазины" };
const LABEL = { pending: ["На проверке", "work"], active: ["Опубликован", "done"], hidden: ["Скрыт", "bad"] } as const;

export default async function ShopsPage() {
  const list = await db.select({ s: shops, owner: users.email }).from(shops).leftJoin(users, eq(users.id, shops.ownerId)).orderBy(asc(shops.status), asc(shops.name));
  const ratings = await shopRatings(list.map((x) => x.s.id));
  return (
    <>
      <PageTitle>Магазины</PageTitle>
      <h2 className="mb-2 font-bold">Подключить магазин вручную</h2>
      <CreateShopForm />
      <p className="mt-2 text-sm text-muted">Магазины также подают заявку сами на странице «Стать партнёром» — такие заявки появляются со статусом «На проверке».</p>
      <section className="panel mt-6 overflow-x-auto p-2">
        <table className="table">
          <thead><tr><th>Магазин</th><th>Владелец</th><th>Рейтинг</th><th>Статус</th><th>Действия</th></tr></thead>
          <tbody>
            {list.map(({ s, owner }) => {
              const r = ratings.get(s.id);
              const [label, tone] = LABEL[s.status];
              return (
                <tr key={s.id}>
                  <td><Link href={`/s/${s.slug}`} className="font-semibold hover:text-berry">{s.name}</Link><div className="text-xs text-muted">{s.address}</div></td>
                  <td>{owner ?? "—"}</td>
                  <td>{r ? `${r.rating.toFixed(1)} (${r.reviews})` : "—"}</td>
                  <td><span className={`badge badge-${tone}`}>{label}</span></td>
                  <td><ShopControls id={s.id} status={s.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}
