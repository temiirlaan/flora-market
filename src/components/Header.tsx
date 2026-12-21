import Link from "next/link";
import { getUser } from "@/lib/auth";
import { APP_NAME, SELLER_WA_LINK } from "@/lib/site";
import { MenuDrawer } from "./MenuDrawer";
import { SideMenu } from "./SideMenu";
import { CartButton } from "./CartButton";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-[21px] font-semibold tracking-tight text-ink" aria-label={`${APP_NAME} — на главную`}>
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
  const user = await getUser();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 md:px-6">
        <MenuDrawer><SideMenu user={user} /></MenuDrawer>
        <Logo />
        <form action="/c/flowers" className="ml-2 hidden flex-1 md:block">
          <label className="sr" htmlFor="q">Поиск магазина</label>
          <input id="q" name="q" className="input max-w-md bg-mist" placeholder="Найти магазин" />
        </form>
        <nav className="ml-auto flex items-center gap-1">
          <Link href="/favorites" className="hidden h-10 items-center rounded-xl px-3 font-semibold hover:bg-mist sm:inline-flex">Избранное</Link>
          <CartButton />
          {!user && <Link href="/login" className="btn btn-sm ml-1">Войти</Link>}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-paper">
      <div className="wrap flex flex-col gap-6 py-10 text-sm text-muted md:flex-row md:justify-between">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3">Маркетплейс цветочных магазинов и кондитерских Алматы. Букет собираете вы, а делает его магазин.</p>
        </div>
        <div className="flex flex-wrap gap-x-12 gap-y-6">
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Покупателям</span>
            <Link href="/c/flowers" className="hover:text-ink">Цветочные магазины</Link>
            <Link href="/cart" className="hover:text-ink">Корзина</Link>
            <Link href="/account" className="hover:text-ink">Мои заказы</Link>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Компания</span>
            <Link href="/about" className="hover:text-ink">О нас</Link>
            <Link href="/contacts" className="hover:text-ink">Контакты</Link>
            <Link href="/support" className="hover:text-ink">Поддержка</Link>
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-ink">Магазинам</span>
            <a href={SELLER_WA_LINK} target="_blank" rel="noopener noreferrer" className="hover:text-ink">Стать продавцом</a>
            <Link href="/panel" className="hover:text-ink">Кабинет магазина</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
