import { money, ORDER_STATUS, PAYMENT_METHODS } from "@/lib/format";
import { fileUrl } from "@/lib/storage";
import type { Order } from "@/db/schema";
import { OrderActions } from "./OrderActions";

type Line = { id: string; title: string; lines: string[]; price: number; qty: number; previewPath: string | null };

export function OrderCard({ o, items, shopId, shopName, admin }: { o: Order; items: Line[]; shopId: string; shopName?: string; admin?: boolean }) {
  const st = ORDER_STATUS[o.status];
  return (
    <article className="panel p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-extrabold">№{o.number}</h2>
        <span className={`badge badge-${st.tone}`}>{st.label}</span>
        {shopName && <span className="font-semibold text-muted">{shopName}</span>}
        <span className="ml-auto text-sm text-muted">создан {o.createdAt.toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
      </div>
      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_300px]">
        <ul className="flex flex-col gap-4">
          {items.map((i) => (
            <li key={i.id} className="flex gap-4">
              {i.previewPath ? (
                <a href={fileUrl(i.previewPath)!} target="_blank" rel="noreferrer" className="flex-none" title="Открыть картинку целиком">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fileUrl(i.previewPath)!} alt={`Макет: ${i.title}`} className="h-36 w-30 rounded-xl border border-line bg-mist object-cover" style={{ width: 120 }} />
                </a>
              ) : <span className="h-36 flex-none rounded-xl bg-blush" style={{ width: 120 }} />}
              <div className="min-w-0">
                <div className="font-bold">{i.title}{i.qty > 1 ? ` × ${i.qty}` : ""}</div>
                <ul className="mt-1 space-y-0.5 text-[15px]">{i.lines.map((l) => <li key={l}>{l}</li>)}</ul>
                <div className="mt-1 text-sm text-muted">{money(i.price)} за букет</div>
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 rounded-xl bg-mist p-4 text-[15px]">
          <div><span className="text-muted">Доставка: </span><b>{new Date(o.deliveryDate).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}, {o.deliveryTime}</b></div>
          <div><span className="text-muted">Получатель: </span>{o.recipientName}</div>
          <div><span className="text-muted">Телефон: </span><a className="link" href={`tel:${o.phone.replace(/[^+\d]/g, "")}`}>{o.phone}</a></div>
          <div><span className="text-muted">Адрес: </span>{o.address}</div>
          <div><span className="text-muted">Оплата: </span>{PAYMENT_METHODS[o.paymentMethod].label}</div>
          {o.postcardName && (
            <div className="rounded-lg border border-dashed border-berry/50 bg-paper p-2">
              <div><span className="text-muted">Открытка: </span><b>{o.postcardName}</b>{o.postcardPrice ? ` · ${money(o.postcardPrice)}` : ""}</div>
              {o.postcardText ? <div className="mt-1 whitespace-pre-line italic">«{o.postcardText}»</div> : <div className="mt-1 text-sm text-muted">без текста</div>}
            </div>
          )}
          {o.comment && <div><span className="text-muted">Комментарий: </span>{o.comment}</div>}
          {o.shopNote && <div><span className="text-muted">Ответ магазина: </span>{o.shopNote}</div>}
          <div className="mt-auto border-t border-line pt-2 text-lg font-extrabold">{money(o.total)}</div>
        </div>
      </div>
      <OrderActions shopId={shopId} orderId={o.id} status={o.status} admin={admin} />
    </article>
  );
}
