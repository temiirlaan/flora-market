import { requireShop } from "@/lib/auth";
import { PageTitle } from "@/components/Shell";
import { PayoutForm } from "@/components/PayoutForm";

export const metadata = { title: "Выплаты" };

export default async function PayoutsPage() {
  const { shop } = await requireShop();
  const filled = !!(shop.payoutKaspiPhone || shop.payoutIban);
  return (
    <>
      <PageTitle>Выплаты</PageTitle>
      {!filled && <p className="notice notice-info mb-5">Укажите реквизиты, чтобы получать деньги за онлайн-заказы. Сейчас покупатели платят наличными курьеру.</p>}
      <div className="max-w-3xl"><PayoutForm shop={shop} /></div>
    </>
  );
}
