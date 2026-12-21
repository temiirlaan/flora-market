import { PaymentMethods } from "@/components/PaymentMethods";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getDict()).pay.title };
}

export default async function PaymentMethodsPage() {
  const t = (await getDict()).pay;
  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">{t.title}</h1>
      <p className="mt-2 text-muted">{t.lead}</p>
      <PaymentMethods />
    </div>
  );
}
