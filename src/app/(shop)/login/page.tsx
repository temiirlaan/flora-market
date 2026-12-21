import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Вход" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="wrap flex justify-center py-12">
      <div className="panel w-full max-w-md p-7">
        <h1 className="text-2xl font-extrabold">Вход</h1>
        <p className="mb-6 mt-1 text-muted">Для покупателей, магазинов и администраторов.</p>
        <LoginForm next={next} />
      </div>
    </div>
  );
}
