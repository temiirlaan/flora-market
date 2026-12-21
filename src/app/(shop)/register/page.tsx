import { RegisterForm } from "@/components/AuthForms";

export const metadata = { title: "Регистрация" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="wrap flex justify-center py-12">
      <div className="panel w-full max-w-md p-7">
        <h1 className="text-2xl font-extrabold">Регистрация</h1>
        <p className="mb-6 mt-1 text-muted">Нужна, чтобы оформить заказ и следить за доставкой.</p>
        <RegisterForm next={next} />
      </div>
    </div>
  );
}
