import { requireShop } from "@/lib/auth";
import { connectLink } from "@/lib/telegram";
import { PageTitle } from "@/components/Shell";
import { TelegramConnect, WhatsappForm } from "@/components/NotifySettings";

export const metadata = { title: "Уведомления" };

export default async function NotificationsPage() {
  const { shop } = await requireShop();
  return (
    <>
      <PageTitle hint="Куда присылать сообщение о новом заказе, чтобы не держать кабинет открытым.">Уведомления</PageTitle>
      <div className="flex max-w-3xl flex-col gap-4">
        <TelegramConnect shopId={shop.id} connected={!!shop.notifyTelegramChatId} link={connectLink(shop.id)} />
        <WhatsappForm shopId={shop.id} phone={shop.notifyWhatsappPhone} />
      </div>
    </>
  );
}
