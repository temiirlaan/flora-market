"use client";

import { useState } from "react";

const Ico = ({ children }: { children: React.ReactNode }) => (
  <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-mist text-ink">{children}</span>
);

const METHODS = [
  {
    key: "cash", title: "Наличными курьеру", text: "Оплата при получении заказа.", ready: true,
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></svg>,
  },
  {
    key: "apple", title: "Apple Pay", text: "Оплата в одно касание на iPhone и Mac.", ready: false,
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.2.8 1.1 1.7 2.3 2.9 2.3 1.2-.1 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.5 1.3-2.6 0 0-2.5-1-2.5-3.7ZM14.2 5.8c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.6 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2-.5 2.6-1.3Z" /></svg>,
  },
  {
    key: "google", title: "Google Pay", text: "Для телефонов на Android.", ready: false,
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M20 12.2c0-.6 0-1.1-.1-1.6H12v3.1h4.5a3.9 3.9 0 0 1-1.7 2.5v2h2.7c1.6-1.4 2.5-3.5 2.5-6Z" /><path d="M12 20.5c2.3 0 4.2-.8 5.5-2.1l-2.7-2.1c-.7.5-1.7.8-2.8.8a5 5 0 0 1-4.7-3.4H4.5v2.1A8.5 8.5 0 0 0 12 20.5Z" /><path d="M7.3 13.7a5 5 0 0 1 0-3.4V8.2H4.5a8.5 8.5 0 0 0 0 7.6l2.8-2.1Z" /></svg>,
  },
];

export function PaymentMethods() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul className="mt-6 flex flex-col gap-3">
        {METHODS.map((m) => (
          <li key={m.key} className="panel flex items-center gap-4 p-5">
            <Ico>{m.icon}</Ico>
            <div className="min-w-0 flex-1">
              <div className="font-bold">{m.title}</div>
              <div className="text-sm text-muted">{m.text}</div>
            </div>
            <span className={`badge ${m.ready ? "badge-done" : "badge-muted"}`}>{m.ready ? "Доступно" : "Скоро"}</span>
          </li>
        ))}
        <li className="panel flex flex-wrap items-center gap-4 p-5">
          <Ico><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></svg></Ico>
          <div className="min-w-0 flex-1">
            <div className="font-bold">Банковская карта</div>
            <div className="text-sm text-muted">Visa, Mastercard, карты Kaspi. Привяжите один раз и платите без ввода данных.</div>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>Привязать карту</button>
        </li>
      </ul>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="card-title">
          <button type="button" aria-label="Закрыть" className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="panel relative w-full max-w-md p-6">
            <h2 id="card-title" className="text-xl font-extrabold">Привязка карты</h2>
            <p className="notice notice-info mt-3">Привязка карт появится после подключения платёжного сервиса. Пока оплатить заказ можно наличными курьеру.</p>
            {/* Макет формы. Поля отключены: номера карт мы никогда не храним у себя, их примет платёжный сервис. */}
            <fieldset disabled className="mt-4 flex flex-col gap-3 opacity-60">
              <label className="field"><span className="label">Номер карты</span><input className="input" placeholder="0000 0000 0000 0000" /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="field"><span className="label">Срок</span><input className="input" placeholder="ММ/ГГ" /></label>
                <label className="field"><span className="label">CVV</span><input className="input" placeholder="•••" /></label>
              </div>
              <button type="button" className="btn mt-1">Привязать</button>
            </fieldset>
            <button type="button" className="btn btn-ghost mt-3 w-full" onClick={() => setOpen(false)}>Понятно</button>
          </div>
        </div>
      )}
    </>
  );
}
