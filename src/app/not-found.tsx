import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap flex min-h-[70dvh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-3xl font-extrabold">Страница не найдена</h1>
      <p className="text-muted">Возможно, магазин скрыт или ссылка устарела.</p>
      <Link href="/" className="btn">На главную</Link>
    </div>
  );
}
