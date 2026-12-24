import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { photos, planPayments, shops, supportTickets } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { Shell } from "@/components/Shell";
import { AdminIcon } from "@/components/AdminIcons";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin");
  const [[ph], [sh], [tk], [pp]] = await Promise.all([
    db.select({ n: count() }).from(photos).where(and(eq(photos.moderation, "pending"), eq(photos.status, "ready"))),
    db.select({ n: count() }).from(shops).where(eq(shops.status, "pending")),
    db.select({ n: count() }).from(supportTickets).where(eq(supportTickets.status, "open")),
    db.select({ n: count() }).from(planPayments).where(eq(planPayments.status, "pending")),
  ]);
  return (
    <Shell title="Админ-панель" user={user} nav={[
      { href: "/admin", label: "Обзор", icon: AdminIcon.today },
      { href: "/admin/orders", label: "Все заказы", icon: AdminIcon.orders },
      { href: "/admin/shops", label: "Магазины", badge: Number(sh.n), icon: AdminIcon.shop },
      { href: "/admin/payments", label: "Оплата тарифов", badge: Number(pp.n), icon: AdminIcon.money },
      { href: "/admin/moderation", label: "Модерация фото", badge: Number(ph.n), icon: AdminIcon.photo },
      { href: "/admin/support", label: "Поддержка", badge: Number(tk.n), icon: AdminIcon.support },
      { href: "/admin/users", label: "Пользователи", icon: AdminIcon.users },
    ]}>
      {children}
    </Shell>
  );
}
