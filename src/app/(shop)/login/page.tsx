import { LoginForm } from "@/components/AuthForms";
import { getDict } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getDict()).auth.login };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [{ next }, t] = await Promise.all([searchParams, getDict()]);
  return (
    <div className="wrap flex justify-center py-12">
      <div className="panel w-full max-w-md p-7">
        <h1 className="text-2xl font-extrabold">{t.auth.login}</h1>
        <p className="mb-6 mt-1 text-muted">{t.auth.loginLead}</p>
        <LoginForm next={next} />
      </div>
    </div>
  );
}
