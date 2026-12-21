import { APP_NAME, CONTACTS, SELLER_WA_LINK, SUPPORT_WA_LINK } from "@/lib/site";

export const metadata = { title: "Контакты" };

export default function ContactsPage() {
  const rows = [
    { label: "Телефон", value: <a href={`tel:${CONTACTS.phone.replace(/\s/g, "")}`} className="link">{CONTACTS.phone}</a> },
    { label: "WhatsApp", value: <a href={SUPPORT_WA_LINK} target="_blank" rel="noopener noreferrer" className="link">Написать в WhatsApp</a> },
    { label: "Почта", value: <a href={`mailto:${CONTACTS.email}`} className="link">{CONTACTS.email}</a> },
    { label: "Офис", value: CONTACTS.address },
    { label: "Часы работы", value: CONTACTS.hours },
  ];
  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">Контакты</h1>
      <p className="mt-2 text-muted">Мы на связи каждый день. Если вопрос по заказу, быстрее всего написать в WhatsApp или через раздел «Поддержка».</p>
      <dl className="panel mt-6 divide-y divide-line">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-wrap justify-between gap-2 px-6 py-4">
            <dt className="text-muted">{r.label}</dt>
            <dd className="font-semibold">{r.value}</dd>
          </div>
        ))}
      </dl>
      <div className="panel mt-6 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-lg font-extrabold">У вас цветочный магазин или кондитерская?</h2>
          <p className="text-sm text-muted">Подключим к {APP_NAME} и поможем заполнить витрину.</p>
        </div>
        <a href={SELLER_WA_LINK} target="_blank" rel="noopener noreferrer" className="btn btn-sage">Стать продавцом</a>
      </div>
    </div>
  );
}
