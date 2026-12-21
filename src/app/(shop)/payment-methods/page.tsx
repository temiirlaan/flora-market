import { PaymentMethods } from "@/components/PaymentMethods";

export const metadata = { title: "Способы оплаты" };

export default function PaymentMethodsPage() {
  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">Способы оплаты</h1>
      <p className="mt-2 text-muted">Как можно оплатить заказ. Данные карт хранит платёжный сервис, у нас их нет.</p>
      <PaymentMethods />
    </div>
  );
}
