import Link from "next/link";
import { getUser } from "@/lib/auth";
import { APP_NAME, sellerWaLink } from "@/lib/site";
import { getDict } from "@/lib/i18n/server";
import { MenuDrawer } from "./MenuDrawer";
import { SideMenu } from "./SideMenu";
import { CartButton } from "./CartButton";

export function Logo({ homeLabel = "на главную" }: { homeLabel?: string }) {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-[21px] font-semibold tracking-tight text-ink" aria-label={`${APP_NAME} — ${homeLabel}`}>
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="11" r="6" fill="#c42e5a" />
        <circle cx="10.5" cy="15" r="5" fill="#e0688b" />
        <circle cx="21.5" cy="15" r="5" fill="#e0688b" />
        <path d="M16 17v12M16 23c-3-1-5-3-6-6M16 25c3-1 5-3 6-6" stroke="#6f9a52" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      {APP_NAME}
    </Link>
  );
}

export async function Header() {
  const [user, t] = await Promise.all([getUser(), getDict()]);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 md:px-6">
        <MenuDrawer><SideMenu user={user} t={t} /></MenuDrawer>
        <Logo homeLabel={t.header.home} />
        <form action="/c/flowers" className="ml-2 hidden flex-1 md:block">
          <label className="sr" htmlFor="q">{t.header.search}</label>
          <input id="q" name="q" className="input max-w-md bg-mist" placeholder={t.header.searchPh} />
        </form>
        <nav className="ml-auto flex items-center gap-1">
          <Link href="/favorites" className="hidden h-10 items-center rounded-xl px-3 font-semibold hover:bg-mist sm:inline-flex">{t.menu.favorites}</Link>
          <CartButton />
          {!user && <Link href="/login" className="btn btn-sm ml-1">{t.menu.login}</Link>}
        </nav>
      </div>
    </header>
  );
}

export async function Footer() {
  const t = await getDict();
  return (
    <footer className="mt-16 border-t border-line bg-paper">
      <div className="wrap flex flex-col gap-6 py-10 text-sm text-muted md:flex-row md:justify-between">
        <div className="max-w-sm">
          <Logo homeLabel={t.header.home} />
          <p className="mt-3">{t.footer.about}</p>
        </div>
        <div className="flex flex-wrap gap-x-12 gap-y-6">
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-ink">{t.footer.buyers}</span>
            <Link href="/c/flowers" className="hover:text-ink">{t.footer.flowerShops}</Link>
            <Link href="/cart" className="hover:text-ink">{t.header.cart}</Link>
            <Link href="/account" className="hover:text-ink">{t.menu.orders}</Link>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-ink">{t.footer.company}</span>
            <Link href="/about" className="hover:text-ink">{t.menu.about}</Link>
            <Link href="/contacts" className="hover:text-ink">{t.menu.contacts}</Link>
            <Link href="/support" className="hover:text-ink">{t.menu.support}</Link>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-ink">{t.footer.shops}</span>
            <a href={sellerWaLink(t)} target="_blank" rel="noopener noreferrer" className="hover:text-ink">{t.menu.seller}</a>
            <Link href="/panel" className="hover:text-ink">{t.menu.cabinet}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
