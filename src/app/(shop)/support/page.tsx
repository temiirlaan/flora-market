import Link from "next/link";
import { CONTACTS, SUPPORT_WA_LINK } from "@/lib/site";

export const metadata = { title: "Поддержка" };

const FAQ = [
  { q: "Где мой заказ?", a: "Статус каждого заказа виден в разделе «Мои заказы». Он меняется, когда магазин принимает, собирает и передаёт заказ курьеру." },
  { q: "Как отменить заказ?", a: "Пока магазин не принял заказ, его можно отменить в «Моих заказах». Если заказ уже принят, напишите нам." },
  { q: "Букет не похож на картинку", a: "Напишите нам с номером заказа и фото — разберёмся с магазином." },
];

export default function SupportPage() {
  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">Поддержка</h1>
      <p className="mt-2 text-muted">Ответим в WhatsApp. {CONTACTS.hours}.</p>
      <div className="panel mt-6 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-lg font-extrabold">Написать в поддержку</h2>
          <p className="text-sm text-muted">Укажите номер заказа из раздела <Link href="/account" className="link">«Мои заказы»</Link>, так мы ответим быстрее.</p>
        </div>
        <a href={SUPPORT_WA_LINK} target="_blank" rel="noopener noreferrer" className="btn">Написать в WhatsApp</a>
      </div>
      <h2 className="mt-10 text-xl font-extrabold">Частые вопросы</h2>
      <div className="mt-4 flex flex-col gap-3">
        {FAQ.map((f) => (
          <details key={f.q} className="panel group p-5">
            <summary className="cursor-pointer font-bold">{f.q}</summary>
            <p className="mt-2 text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
