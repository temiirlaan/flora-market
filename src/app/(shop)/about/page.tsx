import Link from "next/link";
import { APP_NAME } from "@/lib/site";

export const metadata = { title: "О нас" };

export default function AboutPage() {
  const facts = [
    { n: "2026", t: "год запуска" },
    { n: "Алматы", t: "первый город" },
    { n: "24/7", t: "приём заказов" },
  ];
  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">О нас</h1>
      <div className="mt-4 space-y-4 text-[17px] text-muted">
        <p>{APP_NAME} — маркетплейс цветочных магазинов и кондитерских. Мы собрали в одном месте местных мастеров, чтобы порадовать близкого человека было просто: выбрать букет или торт, оформить доставку и не переписываться часами в мессенджерах.</p>
        <p>Букет можно собрать самому в конструкторе: цветы поштучно, обёртка, лента. Магазин получает заказ с картинкой и точным составом и делает его так, как вы задумали.</p>
        <p>Мы работаем с небольшими магазинами и помогаем им продавать онлайн: витрина, приём заказов, обработка фото и отзывы — всё в одном кабинете.</p>
      </div>
      <dl className="mt-8 grid grid-cols-3 gap-3">
        {facts.map((f) => (
          <div key={f.t} className="panel p-5 text-center">
            <dt className="font-display text-xl font-semibold text-berry">{f.n}</dt>
            <dd className="mt-1 text-sm text-muted">{f.t}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/c/flowers" className="btn">Выбрать магазин</Link>
        <Link href="/contacts" className="btn btn-ghost">Контакты</Link>
      </div>
    </div>
  );
}
