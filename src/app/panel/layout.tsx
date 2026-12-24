import Link from "next/link";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireShop } from "@/lib/auth";
import { addDays, GRACE_DAYS, planDate, planState } from "@/lib/plans";
import { Shell } from "@/components/Shell";
import { ShopLogo } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user, shop } = await requireShop();
  const [{ n }] = await db.select({ n: count() }).from(orders).where(and(eq(orders.shopId, shop.id), eq(orders.status, "new")));
  const state = shop.status === "active" ? planState(shop.paidUntil) : "ok";
  return (
    <Shell
      title="Кабинет магазина"
      user={user}
      subtitle={
        <div className="flex items-center gap-3">
          <ShopLogo name={shop.name} accent={shop.accent} logo={null} size={36} />
          <div className="min-w-0">
            <div className="truncate font-bold">{shop.name}</div>
            <div className="text-xs text-muted">{shop.status === "active" ? (state === "expired" ? "Скрыт: тариф не оплачен" : "Опубликован") : shop.status === "pending" ? "На проверке" : "Скрыт"}</div>
          </div>
        </div>
      }
      nav={[
        { href: "/panel", label: "Заказы", badge: Number(n) },
        { href: "/panel/catalog", label: "Товары" },
        { href: "/panel/bouquets", label: shop.category === "cakes" ? "Готовые торты" : "Готовые букеты" },
        { href: "/panel/postcards", label: "Открытки" },
        { href: "/panel/settings", label: "Профиль магазина" },
        { href: "/panel/plan", label: "Тариф" },
        { href: "/panel/payouts", label: "Выплаты" },
        { href: "/panel/notifications", label: "Уведомления" },
        { href: `/s/${shop.slug}`, label: "Витрина магазина" },
      ]}
    >
      {user.role === "admin" && <p className="notice notice-info mb-5">Вы смотрите кабинет как администратор.</p>}
      {shop.status === "pending" && <p className="notice notice-info mb-5">Магазин на проверке у администратора. Пока заполните каталог — покупатели увидят его после одобрения.</p>}
      {shop.status === "hidden" && <p className="notice notice-err mb-5">Магазин скрыт администратором и не принимает заказы.</p>}
      {shop.paidUntil && state !== "ok" && (
        <p className={`notice mb-5 ${state === "soon" ? "notice-info" : "notice-err"}`}>
          {state === "soon" ? `Тариф закончится ${planDate(shop.paidUntil)}. Продлите его, чтобы магазин остался на витрине.`
            : state === "grace" ? `Срок тарифа закончился. ${planDate(addDays(shop.paidUntil, GRACE_DAYS))} магазин пропадёт с витрины.`
            : "Тариф не оплачен, поэтому покупатели не видят магазин. Товары и текущие заказы сохранены."}{" "}
          <Link href="/panel/plan" className="link">Продлить тариф</Link>
        </p>
      )}
      {children}
    </Shell>
  );
}
