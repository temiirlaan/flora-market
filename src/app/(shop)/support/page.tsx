import Link from "next/link";
import { supportWaLink } from "@/lib/site";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getDict()).support.title };
}

export default async function SupportPage() {
  const t = await getDict();
  const s = t.support;
  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">{s.title}</h1>
      <p className="mt-2 text-muted">{s.lead(t.contacts.hoursVal)}</p>
      <div className="panel mt-6 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-lg font-extrabold">{s.write}</h2>
          <p className="text-sm text-muted">{s.writeText1}<Link href="/account" className="link">«{t.menu.orders}»</Link>{s.writeText2}</p>
        </div>
        <a href={supportWaLink(t)} target="_blank" rel="noopener noreferrer" className="btn">{t.contacts.writeWa}</a>
      </div>
      <h2 className="mt-10 text-xl font-extrabold">{s.faq}</h2>
      <div className="mt-4 flex flex-col gap-3">
        {s.faqList.map(([q, a]) => (
          <details key={q} className="panel group p-5">
            <summary className="cursor-pointer font-bold">{q}</summary>
            <p className="mt-2 text-muted">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
