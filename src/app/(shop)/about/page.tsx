import Link from "next/link";
import { APP_NAME } from "@/lib/site";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getDict()).about.title };
}

export default async function AboutPage() {
  const t = await getDict();
  return (
    <div className="wrap max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold">{t.about.title}</h1>
      <div className="mt-4 space-y-4 text-[17px] text-muted">
        {t.about.p.map((p, i) => <p key={i}>{p(APP_NAME)}</p>)}
      </div>
      <dl className="mt-8 grid grid-cols-3 gap-3">
        {t.about.facts.map(([n, label]) => (
          <div key={label} className="panel p-5 text-center">
            <dt className="font-display text-xl font-semibold text-berry">{n}</dt>
            <dd className="mt-1 text-sm text-muted">{label}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/c/flowers" className="btn">{t.home.pickShop}</Link>
        <Link href="/contacts" className="btn btn-ghost">{t.menu.contacts}</Link>
      </div>
    </div>
  );
}
