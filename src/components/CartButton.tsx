"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import { useDict } from "@/lib/i18n/client";

export function CartButton() {
  const lines = useCart();
  const t = useDict();
  const n = lines.reduce((a, l) => a + l.qty, 0);
  return (
    <Link href="/cart" className="relative inline-flex h-10 items-center gap-2 rounded-xl px-3 font-semibold hover:bg-mist" aria-label={`${t.header.cart}, ${n}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M5 7h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9L5 7Z" /><path d="M9 10V6a3 3 0 0 1 6 0v4" /></svg>
      <span className="hidden sm:inline">{t.header.cart}</span>
      {n > 0 && <span className="absolute -top-1 left-6 grid h-5 min-w-5 place-items-center rounded-full bg-berry px-1 text-[11px] font-bold text-on-berry">{n}</span>}
    </Link>
  );
}
