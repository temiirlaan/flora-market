"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, label, badge }: { href: string; label: string; badge?: number }) {
  const path = usePathname();
  const root = href.split("/").length === 2; // /panel, /admin — только точное совпадение
  const active = root ? path === href : path.startsWith(href);
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={`flex h-10 flex-none items-center justify-between gap-3 rounded-xl px-3 text-[15px] font-semibold ${active ? "bg-blush text-berry" : "text-ink hover:bg-mist"}`}>
      {label}
      {!!badge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-berry px-1.5 text-[11px] text-white">{badge}</span>}
    </Link>
  );
}
