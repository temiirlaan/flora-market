import { PartnerForm } from "@/components/AuthForms";

export const metadata = { title: "Стать партнёром" };

export default function PartnersPage() {
  return (
    <div className="wrap grid gap-8 py-12 lg:grid-cols-[1fr_520px]">
      <div className="max-w-xl">
        <h1 className="text-3xl font-extrabold md:text-4xl">Продавайте букеты через Flora</h1>
        <p className="mt-4 text-[17px] text-muted">Покупатели сами собирают букет из ваших цветов по вашим ценам. Вы получаете заказ с картинкой и точным составом — без переписки в мессенджерах.</p>
        <ul className="mt-6 space-y-3">
          {[
            "Загружаете цветы, обёртки и ленты со своими ценами",
            "Фото обрабатываются автоматически: фон убирается, цвет выравнивается",
            "Заказы приходят в кабинет: принять, собрать, отправить",
          ].map((t) => (
            <li key={t} className="flex gap-3"><span className="mt-1 h-5 w-5 flex-none rounded-full bg-sage-soft text-center text-xs leading-5 text-sage">✓</span>{t}</li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-muted">После заявки магазин проверит администратор. До одобрения вы можете заполнить каталог.</p>
      </div>
      <div className="panel p-7">
        <h2 className="mb-5 text-xl font-extrabold">Заявка магазина</h2>
        <PartnerForm />
      </div>
    </div>
  );
}
