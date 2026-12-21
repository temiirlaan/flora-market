import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { photos, shops } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { Shell } from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin");
  const [[ph], [sh]] = await Promise.all([
    db.select({ n: count() }).from(photos).where(and(eq(photos.moderation, "pending"), eq(photos.status, "ready"))),
    db.select({ n: count() }).from(shops).where(eq(shops.status, "pending")),
  ]);
  return (
    <Shell title="Админ-панель" user={user} nav={[
      { href: "/admin", label: "Обзор" },
      { href: "/admin/orders", label: "Все заказы" },
      { href: "/admin/shops", label: "Магазины", badge: Number(sh.n) },
      { href: "/admin/moderation", label: "Модерация фото", badge: Number(ph.n) },
      { href: "/admin/users", label: "Пользователи" },
    ]}>
      {children}
    </Shell>
  );
}
