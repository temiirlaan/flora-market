"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { checkoutPostcards, placeOrder } from "@/app/actions/orders";
import { cart, useCart } from "@/lib/cart";
import { addDays, almatyDay, availableSlots, firstDeliveryDay } from "@/lib/delivery";
import { DELIVERY_SLOTS, money, PAYMENT_METHODS, type PaymentMethod } from "@/lib/format";
import { groupByShop, LinePreview } from "./CartView";
import { useDict } from "@/lib/i18n/client";
import { Empty, Notice } from "./ui";

export function CheckoutForm({ defaults }: { defaults: { name: string; phone: string } }) {
  const lines = useCart();
  const d = useDict();
  const t = d.checkout;
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // «Сейчас» обновляем при смене даты и после отказа сервера, чтобы выбор не менялся незаметно для покупателя
  const [now, setNow] = useState(() => new Date());
  const [day, setDay] = useState(() => firstDeliveryDay(now));
  const [slot, setSlot] = useState(DELIVERY_SLOTS[2]);
  const minDay = firstDeliveryDay(now);
  // пока дату набирают с клавиатуры, она может быть неполной — тогда показываем интервалы ближайшего дня
  const slots = availableSlots(day > minDay ? day : minDay, now);
  const deliverySlot = slots.includes(slot) ? slot : slots[0];
  const groups = groupByShop(lines);
  const shopKey = groups.map((g) => g.shopId).join(",");
  const [cards, setCards] = useState<CheckoutPostcard[]>([]);
  const [picked, setPicked] = useState<Record<string, { postcardId: string; text: string }>>({});
  useEffect(() => {
    if (!shopKey) return;
    let alive = true;
    checkoutPostcards(shopKey.split(",")).then((r) => { if (alive) setCards(r); });
    return () => { alive = false; };
  }, [shopKey]);
  // открытка, выбранная в конструкторе: подставляем один раз, дальше решает покупатель
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (prefilled || !lines.length) return;
    setPrefilled(true);
    const fromBuilder = lines.filter((l) => l.postcardId).map((l) => [l.shopId, { postcardId: l.postcardId!, text: "" }] as const);
    setPicked((p) => ({ ...Object.fromEntries(fromBuilder), ...p }));
  }, [lines, prefilled]);
  const pickedCards = groups.map((g) => {
    const p = picked[g.shopId];
    const c = p && cards.find((x) => x.id === p.postcardId && x.shopId === g.shopId);
    return c ? { shopId: g.shopId, card: c, text: p.text } : null;
  }).filter((x) => x !== null);
  const total = lines.reduce((a, l) => a + l.price * l.qty, 0) + pickedCards.reduce((a, p) => a + p.card.price, 0);

  if (!lines.length) return <div className="mt-6"><Empty title={t.empty} action={{ href: "/c/flowers", label: d.home.pickShop }} /></div>;

  function submit(fd: FormData) {
    setError(null);
    start(async () => {
      const res = await placeOrder({
        recipientName: String(fd.get("recipientName") ?? ""),
        phone: String(fd.get("phone") ?? ""),
        address: String(fd.get("address") ?? ""),
        deliveryDate: day,
        deliveryTime: deliverySlot,
        comment: String(fd.get("comment") ?? ""),
        paymentMethod: String(fd.get("paymentMethod") ?? "cash"),
        postcards: pickedCards.map((p) => ({ shopId: p.shopId, postcardId: p.card.id, text: p.text })),
        lines: lines.map((l) => ({ shopId: l.shopId, bouquetId: l.bouquetId, composition: l.composition, qty: l.qty, preview: l.preview, title: l.title, clientPrice: l.price })),
      });
      if (res.error) {
        const fresh = new Date(), first = firstDeliveryDay(fresh);
        setError(res.error);
        setNow(fresh);
        setDay((v) => (v < first ? first : v));
        return;
      }
      cart.clear();
      router.push(`/account?placed=${res.count}`);
    });
  }

  return (
    // onSubmit, а не action: после action React сбрасывает поля, и при ошибке покупатель терял бы адрес и время
    <form onSubmit={(e) => { e.preventDefault(); submit(new FormData(e.currentTarget)); }} className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="flex min-w-0 flex-col gap-4">
        <section className="panel grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="text-lg font-extrabold sm:col-span-2">{t.recipient}</h2>
          <label className="field"><span>{t.name}</span><input name="recipientName" className="input" required defaultValue={defaults.name} autoComplete="name" /></label>
          <label className="field"><span>{t.phone}</span><input name="phone" className="input" required defaultValue={defaults.phone} inputMode="tel" placeholder="+7 700 000 00 00" autoComplete="tel" /></label>
          <label className="field sm:col-span-2"><span>{t.address}</span><input name="address" className="input" required placeholder={t.addressPh} autoComplete="street-address" /></label>
          <label className="field"><span>{t.date}</span><input type="date" name="deliveryDate" className="input" required min={minDay} max={addDays(almatyDay(now), 60)} value={day} onChange={(e) => { setDay(e.target.value); setNow(new Date()); }} /></label>
          <label className="field"><span>{t.time}</span>
            <select name="deliveryTime" className="select" required value={deliverySlot} onChange={(e) => setSlot(e.target.value)}>
              {slots.map((s) => <option key={s}>{s}</option>)}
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
        {groups.filter((g) => cards.some((c) => c.shopId === g.shopId)).map((g) => {
          const mine = cards.filter((c) => c.shopId === g.shopId);
          const cur = picked[g.shopId];
          const set = (v: { postcardId: string; text: string } | null) => setPicked((p) => {
            const n = { ...p };
            if (v) n[g.shopId] = v; else delete n[g.shopId];
            return n;
          });
          return (
            <fieldset key={g.shopId} className="panel min-w-0 p-5" data-testid="postcards">
              <legend className="sr">{t.postcard}</legend>
              <h2 className="text-lg font-extrabold" aria-hidden>{t.postcard}{groups.length > 1 ? <span className="font-semibold text-muted"> · {g.shopName}</span> : null}</h2>
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                <PostcardTile active={!cur} onPick={() => set(null)} name={t.postcardNone} />
                {mine.map((c) => (
                  <PostcardTile key={c.id} active={cur?.postcardId === c.id} onPick={() => set({ postcardId: c.id, text: cur?.text ?? "" })}
                    name={c.name} price={c.price ? money(c.price) : t.postcardFree} photo={c.photo} />
                ))}
              </div>
              {cur && (
                <label className="field mt-4"><span>{t.postcardText}</span>
                  <textarea className="textarea" maxLength={300} value={cur.text} placeholder={t.postcardTextPh}
                    onChange={(e) => set({ postcardId: cur.postcardId, text: e.target.value })} />
                </label>
              )}
            </fieldset>
          );
        })}
      </div>
      <aside className="panel h-fit p-5 xl:sticky xl:top-20">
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
              {pickedCards.filter((p) => p.shopId === g.shopId).map((p) => (
                <div key={p.card.id} className="mt-2 flex items-center gap-3 text-sm">
                  <span className="grid h-[53px] w-11 flex-none place-items-center rounded-xl bg-blush text-lg" aria-hidden>✉</span>
                  <span className="min-w-0 flex-1 truncate">{t.postcard}: {p.card.name}</span>
                  <span className="font-semibold">{p.card.price ? money(p.card.price) : t.postcardFree}</span>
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

type CheckoutPostcard = Awaited<ReturnType<typeof checkoutPostcards>>[number];

function PostcardTile({ active, onPick, name, price, photo }: { active: boolean; onPick: () => void; name: string; price?: string; photo?: string | null }) {
  return (
    <button type="button" onClick={onPick} aria-pressed={active}
      className={`flex w-28 flex-none flex-col items-center gap-1.5 rounded-2xl border p-2 text-center text-sm transition ${active ? "border-berry bg-blush" : "border-line hover:border-berry/50"}`}>
      {photo
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={photo} alt="" className="h-24 w-full rounded-xl bg-mist object-cover" />
        : <span className="grid h-24 w-full place-items-center rounded-xl bg-mist text-2xl text-muted" aria-hidden>{price ? "✉" : "—"}</span>}
      <span className="line-clamp-2 font-semibold leading-tight">{name}</span>
      {price && <span className="text-muted">{price}</span>}
    </button>
  );
}
