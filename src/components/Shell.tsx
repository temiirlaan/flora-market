import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "./Header";
import { NavLink } from "./NavLink";

export function Shell({ title, subtitle, nav, children, user }: {
  title: string; subtitle?: React.ReactNode; nav: { href: string; label: string; badge?: number; icon?: React.ReactNode }[]; children: React.ReactNode;
  user: { name: string; email: string };
}) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-paper">
        <div className="flex h-14 items-center gap-4 px-4 md:px-6">
          <Logo />
          <span className="hidden rounded-lg bg-mist px-2 py-1 text-sm font-semibold text-muted sm:inline">{title}</span>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <Link href="/" className="hidden h-9 items-center rounded-lg px-3 font-semibold hover:bg-mist sm:inline-flex">На сайт</Link>
            <span className="hidden text-muted md:inline">{user.email}</span>
            <form action={logoutAction}><button className="h-9 rounded-lg px-3 font-semibold text-muted hover:bg-mist">Выйти</button></form>
          </div>
        </div>
      </header>
      <div className="md:flex">
        <nav className="flex gap-1 overflow-x-auto border-b border-line bg-paper px-3 py-2 md:sticky md:top-14 md:h-[calc(100dvh-56px)] md:w-60 md:flex-none md:flex-col md:border-b-0 md:border-r md:p-3">
          {subtitle && <div className="mb-2 hidden px-2 pt-1 md:block">{subtitle}</div>}
          {nav.map((n) => <NavLink key={n.href} {...n} />)}
        </nav>
        <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}

export function PageTitle({ children, actions, hint }: { children: React.ReactNode; actions?: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold">{children}</h1>
        {hint && <p className="mt-1 max-w-2xl text-sm text-muted">{hint}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Stat({ label, value, hint, icon }: { label: string; value: React.ReactNode; hint?: string; icon?: React.ReactNode }) {
  return (
    <div className="panel p-5">
      {icon && <div className="mb-3 grid h-10 w-10 place-items-center rounded-2xl bg-blush text-berry">{icon}</div>}
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-2xl font-extrabold">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}
