import Link from "next/link";
import { requireShop } from "@/lib/auth";
import { usedItems } from "@/lib/composition";
import { PLANS } from "@/lib/plans";
import { shopCatalog } from "@/lib/queries";
import { fileUrl } from "@/lib/storage";
import { PageTitle } from "@/components/Shell";
import { BouquetForm, NewBouquet } from "@/components/BouquetForm";

export const metadata = { title: "Готовые наборы" };

export default async function BouquetsPage() {
  const { shop } = await requireShop();
  const cat = await shopCatalog(shop.id, true);
  const items = cat.items.map(({ id, kind, name, price, color, options, isStandard, photo }) => ({ id, kind, name, price, color, options, isStandard, photo }));
  const max = PLANS[shop.plan].maxBouquets;
  const onSale = new Set(cat.items.filter((i) => i.isActive).map((i) => i.id));
  /** Позиции набора, снятые с продажи: пока они есть, покупатели набор не видят. */
  const offSale = (b: (typeof cat.bouquets)[number]) => {
    const ids = new Set(usedItems(b.composition).map((u) => u.id).filter((id) => !onSale.has(id)));
    return cat.items.filter((i) => ids.has(i.id)).map((i) => `«${i.name}»`);
  };
  const shown = cat.bouquets.filter((b) => b.isActive && !offSale(b).length).length;
  const cakes = shop.category === "cakes";
  return (
    <>
      <PageTitle>{cakes ? "Готовые торты" : "Готовые букеты"}</PageTitle>
      <p className="-mt-3 mb-5 max-w-2xl text-muted">Покупатель может заказать {cakes ? "торт" : "букет"} как есть или открыть его в конструкторе и изменить. Состав нужен, чтобы конструктор открылся с тем же набором.</p>
      {max !== null && (
        <p className={`mb-5 text-sm ${shown > max ? "notice notice-err" : "text-muted"}`}>
          На витрине {Math.min(shown, max)} из {max} по тарифу «{PLANS[shop.plan].title}».{shown > max && ` Ещё ${shown - max} покупатели не видят.`} <Link href="/panel/plan" className="link">Тариф</Link>
        </p>
      )}
      <div className="mb-6"><NewBouquet label={cakes ? "Новый торт" : "Новый букет"} shopId={shop.id} items={items} doubleLayerPrice={shop.doubleLayerPrice} /></div>
      <div className="flex flex-col gap-4">
        {cat.bouquets.map((b) => {
          const p = b.photoId ? cat.photos.get(b.photoId) : undefined;
          const off = b.isActive ? offSale(b) : [];
          return (
            <div key={b.id}>
              {!!off.length && <p className="notice notice-err mb-2 text-sm">«{b.name}» скрыт с витрины: {off.join(", ")} — не в продаже. Верните в продажу в каталоге или замените в составе.</p>}
              <BouquetForm shopId={shop.id} items={items} doubleLayerPrice={shop.doubleLayerPrice}
                b={{ id: b.id, name: b.name, description: b.description, price: b.price, isActive: b.isActive, composition: b.composition,
                  photo: p ? { url: fileUrl(p.processedPath), status: p.status, moderation: p.moderation, error: p.error } : null }} />
            </div>
          );
        })}
      </div>
    </>
  );
}
