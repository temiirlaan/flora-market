import { CartView } from "@/components/CartView";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getDict()).cart.title };
}

export default async function CartPage({ searchParams }: { searchParams: Promise<{ added?: string }> }) {
  const [{ added }, t] = await Promise.all([searchParams, getDict()]);
  return (
    <div className="wrap py-8">
      <h1 className="text-3xl font-extrabold">{t.cart.title}</h1>
      <CartView justAdded={added === "1"} />
    </div>
  );
}
