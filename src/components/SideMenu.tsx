import { logoutAction } from "@/app/actions/auth";
import { sellerWaLink } from "@/lib/site";
import type { Dict } from "@/lib/i18n/dict";
import { LangSwitch, ThemeSwitch } from "@/lib/i18n/client";
import type { SessionUser } from "@/lib/auth";
import { MenuLink } from "./MenuDrawer";

const I = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const ICON = {
  flowers: <I d="M12 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 0v12m0-5c-2 0-4-1.5-5-4m5 6c2 0 4-1.5 5-4" />,
  cakes: <I d="M4 20h16M5 20v-6h14v6M7 14v-3h10v3M12 11V8" />,
  other: <I d="M4 10h16v10H4zM3 7h18v3H3zm9 0v13" />,
  heart: <I d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  orders: <I d="M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Zm3 5h4m-4 4h4" />,
  support: <I d="M5 12a7 7 0 1 1 3 5.7L4 19l1.3-3.6A7 7 0 0 1 5 12Zm4.5-1.5h.01m2.5 0h.01m2.5 0h.01" />,
  card: <I d="M3 6h18v12H3zM3 10h18M7 15h4" />,
  seller: <I d="M4 10 5.5 4h13L20 10M4 10v10h16V10M4 10h16M9 20v-5h6v5" />,
  cabinet: <I d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z" />,
  contacts: <I d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1Z" />,
  about: <I d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-10v5m0-8h.01" />,
  login: <I d="M14 4h5v16h-5M10 8l4 4-4 4m4-4H4" />,
  logout: <I d="M10 4H5v16h5m4-12 4 4-4 4m4-4H9" />,
};

const Group = ({ title, children }: { title?: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-0.5">
    {title && <div className="px-3 pb-1 pt-3 text-xs font-bold uppercase tracking-wide text-muted">{title}</div>}
    {children}
  </div>
);

/** Содержимое бокового меню витрины. Одно и то же для компьютера (колонка слева) и телефона (выезжающее меню). */
export function SideMenu({ user, t }: { user: SessionUser | null; t: Dict }) {
  const m = t.menu;
  const cabinet =
    user?.role === "admin" ? { href: "/admin", label: m.admin }
    : user?.role === "shop" ? { href: "/panel", label: m.cabinet } : null;
  return (
    <nav aria-label={m.main} className="flex min-h-full flex-col gap-2">
      <Group title={m.catalog}>
        <MenuLink href="/c/flowers" label={t.cat.flowers.title} icon={ICON.flowers} />
        <MenuLink href="/c/cakes" label={t.cat.cakes.title} icon={ICON.cakes} />
        <MenuLink href="/c/other" label={t.cat.other.title} icon={ICON.other} />
      </Group>
      <Group title={m.forYou}>
        <MenuLink href="/favorites" label={m.favorites} icon={ICON.heart} />
        <MenuLink href="/account" label={m.orders} icon={ICON.orders} />
        <MenuLink href="/support" label={m.support} icon={ICON.support} />
        <MenuLink href="/payment-methods" label={m.payments} icon={ICON.card} />
        {cabinet && <MenuLink href={cabinet.href} label={cabinet.label} icon={ICON.cabinet} />}
      </Group>
      <a href={sellerWaLink(t)} target="_blank" rel="noopener noreferrer"
        className="mx-1 mt-2 flex items-center gap-3 rounded-2xl bg-sage-soft px-3 py-3 font-bold text-sage hover:bg-sage-hover">
        <span className="grid h-8 w-8 flex-none place-items-center rounded-xl bg-paper">{ICON.seller}</span>
        <span className="leading-tight">{m.seller}<span className="block text-xs font-semibold opacity-80">{m.sellerHint}</span></span>
      </a>
      <div className="mt-auto border-t border-line pt-2">
        <Group>
          <MenuLink href="/contacts" label={m.contacts} icon={ICON.contacts} />
          <MenuLink href="/about" label={m.about} icon={ICON.about} />
          {user ? (
            <form action={logoutAction}>
              <button className="flex h-11 w-full items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold text-muted hover:bg-mist" title={user.email}>
                <span className="grid h-8 w-8 flex-none place-items-center rounded-xl bg-mist">{ICON.logout}</span>{m.logout}
              </button>
            </form>
          ) : (
            <MenuLink href="/login" label={m.login} icon={ICON.login} />
          )}
        </Group>
        <div className="mt-3 flex flex-col gap-2 px-1"><LangSwitch /><ThemeSwitch /></div>
      </div>
    </nav>
  );
}
