import { requireRole } from "@/lib/auth";
import { CheckoutForm } from "@/components/CheckoutForm";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getDict()).checkout.title };
}

export default async function CheckoutPage() {
  const [user, t] = await Promise.all([requireRole("customer"), getDict()]);
  return (
    <div className="wrap py-8">
      <h1 className="text-3xl font-extrabold">{t.checkout.title}</h1>
      <CheckoutForm defaults={{ name: user.name, phone: user.phone ?? "" }} />
    </div>
  );
}
