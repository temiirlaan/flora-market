"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { closeTicket, createTicket, replyTicket } from "@/app/actions/support";
import { useDict } from "@/lib/i18n/client";
import { Notice } from "./ui";

type OrderOption = { id: string; label: string };

export function NewTicketForm({ orders, orderId }: { orders: OrderOption[]; orderId?: string }) {
  const t = useDict().tickets;
  const [state, action, pending] = useActionState(createTicket, undefined);
  return (
    <form action={action} className="panel grid gap-4 p-6 sm:grid-cols-2">
      <h2 className="text-lg font-extrabold sm:col-span-2">{t.newTitle}</h2>
      <label className="field">
        <span>{t.order}</span>
        <select name="orderId" className="select" defaultValue={orderId ?? orders[0]?.id ?? ""}>
          {orders.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          <option value="">{t.noOrder}</option>
        </select>
      </label>
      <label className="field">
        <span>{t.topic}</span>
        <select name="topic" className="select" defaultValue="order">
          {Object.entries(t.topics).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="field sm:col-span-2">
        <span>{t.message}</span>
        <textarea name="body" className="textarea" required minLength={5} maxLength={2000} placeholder={t.messagePh} />
      </label>
      {state?.error && <div className="sm:col-span-2"><Notice kind="err">{state.error}</Notice></div>}
      <button className="btn sm:col-span-2 sm:justify-self-start" disabled={pending}>{pending ? t.sending : t.send}</button>
    </form>
  );
}

/** labels — для админки (по-русски), на витрине берутся из словаря. */
export function ReplyForm({ ticketId, labels }: { ticketId: string; labels?: { reply: string; placeholder: string } }) {
  const t = useDict().tickets;
  const [state, action, pending] = useActionState(replyTicket.bind(null, ticketId), undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) form.current?.reset(); }, [state]);
  return (
    <form ref={form} action={action} className="flex flex-col gap-3">
      <textarea name="body" className="textarea" required minLength={2} maxLength={2000} placeholder={labels?.placeholder ?? t.replyPh} />
      {state?.error && <Notice kind="err">{state.error}</Notice>}
      <button className="btn btn-sm self-start" disabled={pending}>{labels?.reply ?? t.reply}</button>
    </form>
  );
}

export function CloseTicketButton({ ticketId, label }: { ticketId: string; label?: string }) {
  const t = useDict().tickets;
  const [pending, start] = useTransition();
  return (
    <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => start(() => closeTicket(ticketId))}>
      {label ?? t.closeTicket}
    </button>
  );
}
