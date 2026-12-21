"use client";

import { useState, useTransition } from "react";
import { setOrderStatus } from "@/app/actions/panel";
import { Notice } from "./ui";

const STEPS: Record<string, { to: string; label: string }> = {
  new: { to: "accepted", label: "Принять заказ" },
  accepted: { to: "in_progress", label: "Начать сборку" },
  in_progress: { to: "delivering", label: "Передать курьеру" },
  delivering: { to: "completed", label: "Заказ доставлен" },
};

export function OrderActions({ shopId, orderId, status, admin }: { shopId: string; orderId: string; status: string; admin?: boolean }) {
  const [pending, start] = useTransition();
  const [reject, setReject] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const step = STEPS[status];
  const canReject = status === "new" || status === "accepted";
  if (!step && !canReject && !(admin && !["completed", "cancelled", "rejected"].includes(status))) return null;

  const run = (to: string, n?: string) => start(async () => {
    setErr(null);
    const r = await setOrderStatus(shopId, orderId, to, n);
    if (r?.error) setErr(r.error); else setReject(false);
  });

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
      {reject ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input className="input flex-1" placeholder="Причина для покупателя, например: нет пионов до пятницы" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} autoFocus />
          <button type="button" className="btn btn-danger" disabled={pending} onClick={() => run("rejected", note)}>Отклонить</button>
          <button type="button" className="btn btn-ghost" onClick={() => setReject(false)}>Назад</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {step && <button type="button" className={`btn ${step.to === "completed" ? "btn-sage" : ""}`} disabled={pending} onClick={() => run(step.to)}>{step.label}</button>}
          {canReject && <button type="button" className="btn btn-danger" disabled={pending} onClick={() => setReject(true)}>Отклонить</button>}
          {admin && !["completed", "cancelled", "rejected"].includes(status) && (
            <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => run("cancelled")}>Отменить (админ)</button>
          )}
        </div>
      )}
      {err && <Notice kind="err">{err}</Notice>}
    </div>
  );
}
