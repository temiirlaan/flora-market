import { requireRole } from "@/lib/auth";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata = { title: "Оформление заказа" };

export default async function CheckoutPage() {
  const user = await requireRole("customer");
  return (
    <div className="wrap py-8">
      <h1 className="text-3xl font-extrabold">Оформление заказа</h1>
      <CheckoutForm defaults={{ name: user.name, phone: user.phone ?? "" }} />
    </div>
  );
}
