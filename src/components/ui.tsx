import Link from "next/link";
import { plural } from "@/lib/format";
import { DICTS, type Lang } from "@/lib/i18n/dict";
import type { PhotoView } from "@/lib/types";

/** lang не передан — тексты по-русски (кабинет и админка пока только на русском). */
export function Rating({ value, count, size = "sm", lang }: { value: number; count: number; size?: "sm" | "md"; lang?: Lang }) {
  const t = lang ? DICTS[lang] : null;
  if (!count) return <span className="text-sm text-muted">{t ? t.noReviews : "Пока без отзывов"}</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 ${size === "md" ? "text-[15px]" : "text-sm"}`}>
      <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden><path fill="#e0a21a" d="m10 1.6 2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.5l-5.1 2.8L6 11.6l-4.3-4 5.8-.7z" /></svg>
      <b>{value.toFixed(1)}</b>
      <span className="text-muted">· {t ? t.reviews(count) : `${count} ${plural(count, "отзыв", "отзыва", "отзывов")}`}</span>
    </span>
  );
}

export function ShopLogo({ name, accent, logo, size = 56 }: { name: string; accent: string; logo: PhotoView; size?: number }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo.url} alt="" width={size} height={size} className="flex-none rounded-2xl border border-line bg-paper object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span className="grid flex-none place-items-center rounded-2xl font-extrabold text-white" style={{ width: size, height: size, background: accent, fontSize: size * 0.42 }} aria-hidden>
      {name.trim()[0]?.toUpperCase()}
    </span>
  );
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: { href: string; label: string } }) {
  return (
    <div className="panel flex flex-col items-center gap-3 px-6 py-14 text-center">
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="max-w-md text-muted">{text}</p>}
      {action && <Link href={action.href} className="btn mt-2">{action.label}</Link>}
    </div>
  );
}

export function Notice({ kind, children }: { kind: "ok" | "err" | "info"; children: React.ReactNode }) {
  return <div role={kind === "err" ? "alert" : "status"} className={`notice notice-${kind}`}>{children}</div>;
}
