import { requireShop } from "@/lib/auth";
import { shopCatalog } from "@/lib/queries";
import { fileUrl } from "@/lib/storage";
import { PageTitle } from "@/components/Shell";
import { BouquetForm, NewBouquet } from "@/components/BouquetForm";

export const metadata = { title: "Готовые наборы" };

export default async function BouquetsPage() {
  const { shop } = await requireShop();
  const cat = await shopCatalog(shop.id, true);
  const items = cat.items.map(({ id, kind, name, price, color, options, isStandard, photo }) => ({ id, kind, name, price, color, options, isStandard, photo }));
  const cakes = shop.category === "cakes";
  return (
    <>
      <PageTitle>{cakes ? "Готовые торты" : "Готовые букеты"}</PageTitle>
      <p className="-mt-3 mb-5 max-w-2xl text-muted">Покупатель может заказать {cakes ? "торт" : "букет"} как есть или открыть его в конструкторе и изменить. Состав нужен, чтобы конструктор открылся с тем же набором.</p>
      <div className="mb-6"><NewBouquet label={cakes ? "Новый торт" : "Новый букет"} shopId={shop.id} items={items} doubleLayerPrice={shop.doubleLayerPrice} /></div>
      <div className="flex flex-col gap-4">
        {cat.bouquets.map((b) => {
          const p = b.photoId ? cat.photos.get(b.photoId) : undefined;
          return (
            <BouquetForm key={b.id} shopId={shop.id} items={items} doubleLayerPrice={shop.doubleLayerPrice}
              b={{ id: b.id, name: b.name, description: b.description, price: b.price, isActive: b.isActive, composition: b.composition,
                photo: p ? { url: fileUrl(p.processedPath), status: p.status, moderation: p.moderation, error: p.error } : null }} />
          );
        })}
      </div>
    </>
  );
}
