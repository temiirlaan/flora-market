"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { placeOrder } from "@/app/actions/orders";
import { cart, useCart } from "@/lib/cart";
import { DELIVERY_SLOTS, money, PAYMENT_METHODS, type PaymentMethod } from "@/lib/format";
import { groupByShop, LinePreview } from "./CartView";
import { useDict } from "@/lib/i18n/client";
import { Empty, Notice } from "./ui";

function today(offset = 0) {
  const d = new Date(Date.now() + offset * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function CheckoutForm({ defaults }: { defaults: { name: string; phone: string } }) {
  const lines = useCart();
  const d = useDict();
  const t = d.checkout;
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const groups = groupByShop(lines);
  const total = lines.reduce((a, l) => a + l.price * l.qty, 0);

  if (!lines.length) return <div className="mt-6"><Empty title={t.empty} action={{ href: "/c/flowers", label: d.home.pickShop }} /></div>;

  function submit(fd: FormData) {
    setError(null);
    start(async () => {
      const res = await placeOrder({
        recipientName: String(fd.get("recipientName") ?? ""),
        phone: String(fd.get("phone") ?? ""),
        address: String(fd.get("address") ?? ""),
        deliveryDate: String(fd.get("deliveryDate") ?? ""),
        deliveryTime: String(fd.get("deliveryTime") ?? ""),
        comment: String(fd.get("comment") ?? ""),
        paymentMethod: String(fd.get("paymentMethod") ?? "cash"),
        lines: lines.map((l) => ({ shopId: l.shopId, bouquetId: l.bouquetId, composition: l.composition, qty: l.qty, preview: l.preview, title: l.title, clientPrice: l.price })),
      });
      if (res.error) { setError(res.error); return; }
      cart.clear();
      router.push(`/account?placed=${res.count}`);
    });
  }

  return (
    <form action={submit} className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-4">
        <section className="panel grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="text-lg font-extrabold sm:col-span-2">{t.recipient}</h2>
          <label className="field"><span>{t.name}</span><input name="recipientName" className="input" required defaultValue={defaults.name} autoComplete="name" /></label>
          <label className="field"><span>{t.phone}</span><input name="phone" className="input" required defaultValue={defaults.phone} inputMode="tel" placeholder="+7 700 000 00 00" autoComplete="tel" /></label>
          <label className="field sm:col-span-2"><span>{t.address}</span><input name="address" className="input" required placeholder={t.addressPh} autoComplete="street-address" /></label>
          <label className="field"><span>{t.date}</span><input type="date" name="deliveryDate" className="input" required min={today()} max={today(60)} defaultValue={today()} /></label>
          <label className="field"><span>{t.time}</span>
            <select name="deliveryTime" className="select" required defaultValue={DELIVERY_SLOTS[2]}>
              {DELIVERY_SLOTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="field sm:col-span-2"><span>{t.comment}</span><textarea name="comment" className="textarea" maxLength={500} placeholder={t.commentPh} /></label>
        </section>
        <fieldset className="panel grid gap-2 p-5 sm:grid-cols-2">
          <legend className="sr">{t.payment}</legend>
          <h2 className="text-lg font-extrabold sm:col-span-2" aria-hidden>{t.payment}</h2>
          {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((k) => {
            const m = PAYMENT_METHODS[k];
            return (
              <label key={k} className={`flex items-center gap-3 rounded-2xl border border-line px-4 py-3 ${m.available ? "cursor-pointer has-[:checked]:border-berry has-[:checked]:bg-blush" : "opacity-55"}`}>
                <input type="radio" name="paymentMethod" value={k} defaultChecked={k === "cash"} disabled={!m.available} className="accent-berry" />
                <span className="flex-1 font-semibold">{d.payMethod[k][0]}</span>
                {!m.available && <span className="badge badge-muted">{t.soon}</span>}
              </label>
            );
          })}
        </fieldset>
      </div>
      <aside className="panel h-fit p-5 lg:sticky lg:top-20">
        <h2 className="text-lg font-extrabold">{t.yourOrder}</h2>
        <div className="mt-3 flex flex-col gap-4">
          {groups.map((g) => (
            <div key={g.shopId}>
              <div className="text-sm font-semibold text-muted">{g.shopName}</div>
              {g.lines.map((l) => (
                <div key={l.key} className="mt-2 flex items-center gap-3">
                  <LinePreview l={l} size={44} />
                  <span className="min-w-0 flex-1 truncate">{l.title}{l.qty > 1 ? ` × ${l.qty}` : ""}</span>
                  <span className="font-semibold">{money(l.price * l.qty)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4"><span className="font-semibold">{t.total}</span><span className="text-2xl font-extrabold">{money(total)}</span></div>
        {error && <div className="mt-4"><Notice kind="err">{error}</Notice></div>}
        <button className="btn btn-lg mt-5 w-full" disabled={pending}>{pending ? t.sending : t.confirm}</button>
      </aside>
    </form>
  );
}
