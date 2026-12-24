import { PartnerForm } from "@/components/AuthForms";
import { PlanCards } from "@/components/PlanCards";
import { getDict } from "@/lib/i18n/server";
import { APP_NAME } from "@/lib/site";

export async function generateMetadata() {
  return { title: (await getDict()).partners.title };
}

export default async function PartnersPage() {
  const dict = await getDict();
  const t = dict.partners;
  return (
    <div className="wrap grid gap-8 py-12 lg:grid-cols-[1fr_520px]">
      <div className="max-w-xl">
        <h1 className="text-3xl font-extrabold md:text-4xl">{t.h1(APP_NAME)}</h1>
        <p className="mt-4 text-[17px] text-muted">{t.lead}</p>
        <ul className="mt-6 space-y-3">
          {t.points.map((t) => (
            <li key={t} className="flex gap-3"><span className="mt-1 h-5 w-5 flex-none rounded-full bg-sage-soft text-center text-xs leading-5 text-sage">✓</span>{t}</li>
          ))}
        </ul>
        <h2 className="mb-1 mt-8 text-xl font-extrabold">{dict.plans.title}</h2>
        <p className="mb-4 text-muted">{dict.plans.trial}</p>
        <PlanCards t={dict.plans} />
        <p className="mt-6 text-sm text-muted">{t.note}</p>
      </div>
      <div className="panel p-7">
        <h2 className="mb-5 text-xl font-extrabold">{t.form}</h2>
        <PartnerForm />
      </div>
    </div>
  );
}
