import { requireShop } from "@/lib/auth";
import { photosByIds, photoView } from "@/lib/queries";
import { PageTitle } from "@/components/Shell";
import { ProfileForm } from "@/components/ProfileForm";
import { PhotoUpload } from "@/components/PhotoUpload";
import { ShopLogo } from "@/components/ui";

export const metadata = { title: "Профиль магазина" };

export default async function SettingsPage() {
  const { shop } = await requireShop();
  const ph = await photosByIds([shop.logoPhotoId]);
  const logo = photoView(shop.logoPhotoId ? ph.get(shop.logoPhotoId) : null, true);
  return (
    <>
      <PageTitle>Профиль магазина</PageTitle>
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <ProfileForm shop={shop} />
        <div className="panel flex h-fit flex-col items-center gap-4 p-5 text-center">
          <ShopLogo name={shop.name} accent={shop.accent} logo={logo} size={96} />
          <PhotoUpload shopId={shop.id} target="logo" label={logo ? "Заменить логотип" : "Загрузить логотип"} />
          <p className="text-xs text-muted">Квадратное изображение от 300 px. Без логотипа показывается первая буква названия.</p>
        </div>
      </div>
    </>
  );
}
