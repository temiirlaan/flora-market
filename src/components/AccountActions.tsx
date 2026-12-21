"use client";

import { useActionState, useState, useTransition } from "react";
import { cancelOrder, leaveReview } from "@/app/actions/orders";
import { Notice } from "./ui";
import { useDict } from "@/lib/i18n/client";

export function CancelOrderButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [ask, setAsk] = useState(false);
  const t = useDict().account;
  if (!ask) return <button type="button" className="btn btn-danger btn-sm" onClick={() => setAsk(true)}>{t.cancel}</button>;
  return (
    <span className="flex items-center gap-2 text-sm">
      {t.cancelQ}
      <button type="button" className="btn btn-danger btn-sm" disabled={pending} onClick={() => start(() => cancelOrder(id))}>{t.yes}</button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAsk(false)}>{t.no}</button>
    </span>
  );
}

export function ReviewForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(leaveReview.bind(null, orderId), undefined);
  const [rating, setRating] = useState(0);
  const t = useDict().account;
  if (state?.ok) return <div className="mt-3"><Notice kind="ok">{t.thanks}</Notice></div>;
  return (
    <form action={action} className="mt-4 flex flex-col gap-3 rounded-xl bg-mist p-4">
      <span className="font-semibold">{t.rate}</span>
      <div className="flex gap-1" role="radiogroup" aria-label={t.rating}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={t.of5(n)}
            className={`text-3xl leading-none ${n <= rating ? "text-[#e0a21a]" : "text-line"}`} onClick={() => setRating(n)}>★</button>
        ))}
      </div>
      <input type="hidden" name="rating" value={rating} />
      <textarea name="text" className="textarea" maxLength={1000} placeholder={t.reviewPh} />
      {state?.error && <Notice kind="err">{state.error}</Notice>}
      <button className="btn btn-sm self-start" disabled={pending || !rating}>{t.sendReview}</button>
    </form>
  );
}
