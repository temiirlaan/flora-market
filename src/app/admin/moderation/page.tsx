import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { bouquets, items, photos, postcards, shops } from "@/db/schema";
import { fileUrl } from "@/lib/storage";
import { PageTitle } from "@/components/Shell";
import { ModerationButtons } from "@/components/AdminForms";
import { Empty } from "@/components/ui";

export const metadata = { title: "Модерация фото" };
const PURPOSE: Record<string, string> = { item: "Цветок / упаковка", bouquet: "Готовый букет", logo: "Логотип", postcard: "Открытка" };

export default async function ModerationPage() {
  const list = await db.select({ p: photos, shop: shops.name }).from(photos).leftJoin(shops, eq(shops.id, photos.shopId))
    .where(and(eq(photos.moderation, "pending"), eq(photos.status, "ready"))).orderBy(desc(photos.createdAt)).limit(120);
  const ids = list.map((x) => x.p.id);
  const [its, bqs, pcs] = ids.length ? await Promise.all([
    db.select({ id: items.photoId, name: items.name }).from(items).where(inArray(items.photoId, ids)),
    db.select({ id: bouquets.photoId, name: bouquets.name }).from(bouquets).where(inArray(bouquets.photoId, ids)),
    db.select({ id: postcards.photoId, name: postcards.name }).from(postcards).where(inArray(postcards.photoId, ids)),
  ]) : [[], [], []];
  const nameOf = (id: string) => its.find((x) => x.id === id)?.name ?? bqs.find((x) => x.id === id)?.name ?? pcs.find((x) => x.id === id)?.name;

  return (
    <>
      <PageTitle hint="ИИ уже убрал фон. Проверьте, что фото чистое и подходит: после одобрения оно появится в конструкторе и на витрине.">Модерация фото</PageTitle>
      <p className="-mt-3 mb-5 max-w-2xl text-muted">Фото уже обработаны: фон убран, цвет выровнен. Проверьте, что на фото именно товар, без чужих водяных знаков и посторонних предметов.</p>
      {!list.length && <Empty title="Все фото проверены" text="Новые фото магазинов появятся здесь после обработки." />}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {list.map(({ p, shop }) => (
          <figure key={p.id} className="panel flex flex-col gap-3 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fileUrl(p.processedPath)!} alt="" className={`aspect-square w-full rounded-xl ${p.cutout ? "bg-[conic-gradient(#f1eff3_25%,#fff_0_50%,#f1eff3_0_75%,#fff_0)] bg-[length:20px_20px] object-contain" : "object-cover"}`} />
            <figcaption className="text-sm">
              <div className="font-semibold">{nameOf(p.id) ?? PURPOSE[p.purpose]}</div>
              <div className="text-muted">{shop ?? "—"} · {PURPOSE[p.purpose]}</div>
            </figcaption>
            <ModerationButtons id={p.id} />
          </figure>
        ))}
      </div>
    </>
  );
}
