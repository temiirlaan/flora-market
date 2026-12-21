"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useDict } from "@/lib/i18n/client";

/** Пункт бокового меню с подсветкой текущей страницы. */
export function MenuLink({ href, label, icon, external }: { href: string; label: string; icon: React.ReactNode; external?: boolean }) {
  const path = usePathname();
  const active = !external && (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  const cls = `flex h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition-colors ${active ? "bg-blush text-berry" : "text-ink hover:bg-mist"}`;
  const ico = <span className={`grid h-8 w-8 flex-none place-items-center rounded-xl ${active ? "bg-paper" : "bg-mist"}`}>{icon}</span>;
  if (external) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{ico}{label}</a>;
  }
  return <Link href={href} aria-current={active ? "page" : undefined} className={cls}>{ico}{label}</Link>;
}

/** Кнопка ☰ и выезжающее слева меню для телефона и планшета. Меню рисуется в body: у шапки backdrop-blur, внутри неё fixed не растянется на экран. */
export function MenuDrawer({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const t = useDict();
  const path = usePathname();
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t.menu.open} aria-expanded={open}
        className="grid h-10 w-10 flex-none place-items-center rounded-xl hover:bg-mist lg:hidden">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t.menu.main}>
          <button type="button" aria-label={t.menu.close} className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[300px] max-w-[85vw] flex-col bg-paper shadow-xl">
            <div className="flex h-16 items-center justify-end px-3">
              <button type="button" onClick={() => setOpen(false)} aria-label={t.menu.close} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-mist">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">{children}</div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
