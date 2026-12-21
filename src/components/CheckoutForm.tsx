"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { placeOrder } from "@/app/actions/orders";
import { cart, useCart } from "@/lib/cart";
import { DELIVERY_SLOTS, money } from "@/lib/format";
import { groupByShop, LinePreview } from "./CartView";
import { Empty, Notice } from "./ui";

function today(offset = 0) {
  const d = new Date(Date.now() + offset * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function CheckoutForm({ defaults }: { defaults: { name: string; phone: string } }) {
  const lines = useCart();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const groups = groupByShop(lines);
  const total = lines.reduce((a, l) => a + l.price * l.qty, 0);

  if (!lines.length) return <div className="mt-6"><Empty title="Корзина пуста" action={{ href: "/c/flowers", label: "Выбрать магазин" }} /></div>;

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
          <h2 className="text-lg font-extrabold sm:col-span-2">Получатель</h2>
          <label className="field"><span>Имя получателя</span><input name="recipientName" className="input" required defaultValue={defaults.name} autoComplete="name" /></label>
          <label className="field"><span>Телефон получателя</span><input name="phone" className="input" required defaultValue={defaults.phone} inputMode="tel" placeholder="+7 700 000 00 00" autoComplete="tel" /></label>
          <label className="field sm:col-span-2"><span>Адрес доставки</span><input name="address" className="input" required placeholder="Улица, дом, квартира, подъезд" autoComplete="street-address" /></label>
          <label className="field"><span>Дата</span><input type="date" name="deliveryDate" className="input" required min={today()} max={today(60)} defaultValue={today()} /></label>
          <label className="field"><span>Время</span>
            <select name="deliveryTime" className="select" required defaultValue={DELIVERY_SLOTS[2]}>
              {DELIVERY_SLOTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="field sm:col-span-2"><span>Комментарий для магазина</span><textarea name="comment" className="textarea" maxLength={500} placeholder="Например: открытка с текстом «С днём рождения!»" /></label>
        </section>
        <p className="text-sm text-muted">Оплата при получении. Онлайн-оплата (Kaspi Pay) появится позже.</p>
      </div>
      <aside className="panel h-fit p-5 lg:sticky lg:top-20">
        <h2 className="text-lg font-extrabold">Ваш заказ</h2>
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
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4"><span className="font-semibold">Итого</span><span className="text-2xl font-extrabold">{money(total)}</span></div>
        {error && <div className="mt-4"><Notice kind="err">{error}</Notice></div>}
        <button className="btn btn-lg mt-5 w-full" disabled={pending}>{pending ? "Отправляем…" : "Подтвердить заказ"}</button>
      </aside>
    </form>
  );
}
