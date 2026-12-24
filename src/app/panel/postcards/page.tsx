import Link from "next/link";
import { requireShop } from "@/lib/auth";
import { PLANS } from "@/lib/plans";
import { shopPostcards } from "@/lib/queries";
import { fileUrl } from "@/lib/storage";
import { PageTitle } from "@/components/Shell";
import { NewPostcard, PostcardForm } from "@/components/PostcardForm";

export const metadata = { title: "Открытки" };

export default async function PostcardsPage() {
  const { shop } = await requireShop();
  const allowed = PLANS[shop.plan].postcards;
  const list = await shopPostcards([shop.id], true);
  return (
    <>
      <PageTitle hint="Необязательно. Если добавите открытки, покупатель сможет выбрать одну при оформлении заказа и написать текст — он придёт вместе с заказом.">Открытки</PageTitle>
      {allowed ? <div className="mb-6"><NewPostcard shopId={shop.id} /></div>
        : <p className="notice notice-info mb-6">Открытки доступны в тарифах «Про» и «Макс». Сейчас покупатели их не видят. <Link href="/panel/plan" className="link">Сменить тариф</Link></p>}
      <div className="flex flex-col gap-4">
        {list.map((p) => (
          <PostcardForm key={p.id} shopId={shop.id} p={{
            id: p.id, name: p.name, price: p.price, isActive: p.isActive,
            photo: p.photoRow ? { url: fileUrl(p.photoRow.processedPath), status: p.photoRow.status, moderation: p.photoRow.moderation, error: p.photoRow.error } : null,
          }} />
        ))}
        {!list.length && <p className="text-muted">Открыток пока нет. Покупатели не увидят выбор открытки, пока вы их не добавите.</p>}
      </div>
    </>
  );
}
