import { APP_NAME, CONTACTS, sellerWaLink, supportWaLink } from "@/lib/site";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getDict()).contacts.title };
}

export default async function ContactsPage() {
  const t = await getDict();
  const c = t.contacts;
  const rows = [
    { label: c.phone, value: <a href={`tel:${CONTACTS.phone.replace(/\s/g, "")}`} className="link">{CONTACTS.phone}</a> },
    { label: c.whatsapp, value: <a href={supportWaLink(t)} target="_blank" rel="noopener noreferrer" className="link">{c.writeWa}</a> },
    { label: c.email, value: <a href={`mailto:${CONTACTS.email}`} className="link">{CONTACTS.email}</a> },
    { label: c.office, value: c.address },
    { label: c.hours, value: c.hoursVal },
  ];
  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">{c.title}</h1>
      <p className="mt-2 text-muted">{c.lead}</p>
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
          <h2 className="text-lg font-extrabold">{c.sellerTitle}</h2>
          <p className="text-sm text-muted">{c.sellerText(APP_NAME)}</p>
        </div>
        <a href={sellerWaLink(t)} target="_blank" rel="noopener noreferrer" className="btn btn-sage">{t.menu.seller}</a>
      </div>
    </div>
  );
}
