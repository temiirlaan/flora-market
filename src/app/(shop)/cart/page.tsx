import { CartView } from "@/components/CartView";

export const metadata = { title: "Корзина" };

export default async function CartPage({ searchParams }: { searchParams: Promise<{ added?: string }> }) {
  const { added } = await searchParams;
  return (
    <div className="wrap py-8">
      <h1 className="text-3xl font-extrabold">Корзина</h1>
      <CartView justAdded={added === "1"} />
    </div>
  );
}
