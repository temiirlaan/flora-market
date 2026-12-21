"use client";

import { useActionState, useState, useTransition } from "react";
import { checkTelegram, disconnectTelegram, saveWhatsapp, testTelegram, type ActionResult } from "@/app/actions/panel";
import { Notice } from "./ui";

export function TelegramConnect({ shopId, connected, link }: { shopId: string; connected: boolean; link: string | null }) {
  const [res, setRes] = useState<ActionResult>(undefined);
  const [pending, start] = useTransition();
  const run = (fn: (id: string) => Promise<ActionResult>) => start(async () => setRes(await fn(shopId)));
  return (
    <section className="panel flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-extrabold">Telegram</h2>
        <span className={`badge ${connected ? "badge-done" : "badge-muted"}`}>{connected ? "Подключён" : "Не подключён"}</span>
      </div>
      {!link ? (
        <p className="text-muted">Бот для уведомлений пока не настроен. Администратор должен указать TELEGRAM_BOT_TOKEN и TELEGRAM_BOT_USERNAME.</p>
      ) : connected ? (
        <>
          <p>Новые заказы приходят в Telegram сразу после оформления: состав, адрес, время доставки и открытка.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm" disabled={pending} onClick={() => run(testTelegram)}>Отправить проверку</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(disconnectTelegram)}>Отключить</button>
          </div>
        </>
      ) : (
        <>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Нажмите «Подключить Telegram» — откроется наш бот.</li>
            <li>В Telegram нажмите «Старт». Бот ответит «Готово».</li>
            <li>Вернитесь сюда и нажмите «Проверить подключение».</li>
          </ol>
          <div className="flex flex-wrap gap-2">
            <a href={link} target="_blank" rel="noreferrer" className="btn btn-sm">Подключить Telegram</a>
            <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(checkTelegram)}>Проверить подключение</button>
          </div>
        </>
      )}
      {res?.error && <Notice kind="err">{res.error}</Notice>}
      {res?.ok && <Notice kind="ok">{res.ok}</Notice>}
    </section>
  );
}

export function WhatsappForm({ shopId, phone }: { shopId: string; phone: string }) {
  const [state, action, pending] = useActionState(saveWhatsapp, undefined);
  return (
    <form action={action} className="panel flex flex-col gap-3 p-5">
      <input type="hidden" name="shopId" value={shopId} />
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-extrabold">WhatsApp</h2>
        <span className="badge badge-muted">скоро</span>
      </div>
      <p className="text-muted">Уведомления в WhatsApp появятся позже. Укажите номер заранее — включим их без вашего участия.</p>
      <label className="field max-w-sm"><span>Номер WhatsApp</span>
        <input name="notifyWhatsappPhone" defaultValue={phone} className="input" inputMode="tel" placeholder="+7 700 000 00 00" />
      </label>
      {state?.error && <Notice kind="err">{state.error}</Notice>}
      {state?.ok && <Notice kind="ok">{state.ok}</Notice>}
      <div><button className="btn btn-sm" disabled={pending}>Сохранить</button></div>
    </form>
  );
}
