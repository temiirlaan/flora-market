"use client";

import Link from "next/link";
import { cart, useCart } from "@/lib/cart";
import { money } from "@/lib/format";
import { Empty, Notice } from "./ui";
import type { CartLine } from "@/lib/types";

export function groupByShop(lines: CartLine[]) {
  const m = new Map<string, { shopId: string; shopName: string; shopSlug: string; lines: CartLine[] }>();
  for (const l of lines) {
    if (!m.has(l.shopId)) m.set(l.shopId, { shopId: l.shopId, shopName: l.shopName, shopSlug: l.shopSlug, lines: [] });
    m.get(l.shopId)!.lines.push(l);
  }
  return [...m.values()];
}

export function LinePreview({ l, size = 96 }: { l: CartLine; size?: number }) {
  return l.preview ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={l.preview} alt="" className="flex-none rounded-xl bg-mist object-cover" style={{ width: size, height: size * 1.2 }} />
  ) : <span className="flex-none rounded-xl bg-blush" style={{ width: size, height: size * 1.2 }} />;
}

export function CartView({ justAdded }: { justAdded: boolean }) {
  const lines = useCart();
  const groups = groupByShop(lines);
  const total = lines.reduce((a, l) => a + l.price * l.qty, 0);

  if (!lines.length) {
    return <div className="mt-6"><Empty title="В корзине пусто" text="Выберите магазин и соберите букет — он появится здесь." action={{ href: "/c/flowers", label: "Выбрать магазин" }} /></div>;
  }
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-4">
        {justAdded && <Notice kind="ok">Букет добавлен в корзину.</Notice>}
        {groups.map((g) => (
          <section key={g.shopId} className="panel p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold"><Link href={`/s/${g.shopSlug}`} className="hover:text-berry">{g.shopName}</Link></h2>
              <Link href={`/s/${g.shopSlug}/build`} className="link text-sm">Добавить ещё букет</Link>
            </div>
            <ul className="mt-3 divide-y divide-line">
              {g.lines.map((l) => (
                <li key={l.key} className="flex gap-4 py-4">
                  <LinePreview l={l} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-bold">{l.title}</h3>
                      <span className="flex-none font-extrabold">{money(l.price * l.qty)}</span>
                    </div>
                    <ul className="mt-1 text-sm text-muted">{l.lines.map((x) => <li key={x}>{x}</li>)}</ul>
                    <div className="mt-3 flex items-center gap-2">
                      <button type="button" className="btn btn-ghost btn-sm w-9 px-0" onClick={() => cart.setQty(l.key, l.qty - 1)} disabled={l.qty <= 1} aria-label="Меньше">−</button>
                      <span className="w-6 text-center font-bold" aria-label="Количество">{l.qty}</span>
                      <button type="button" className="btn btn-ghost btn-sm w-9 px-0" onClick={() => cart.setQty(l.key, l.qty + 1)} aria-label="Больше">+</button>
                      <button type="button" className="ml-auto text-sm font-semibold text-muted hover:text-danger" onClick={() => cart.remove(l.key)}>Удалить</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <aside className="panel h-fit p-5 lg:sticky lg:top-20">
        <div className="flex justify-between text-muted"><span>Букетов</span><span>{lines.reduce((a, l) => a + l.qty, 0)}</span></div>
        <div className="mt-1 flex justify-between text-muted"><span>Доставка</span><span>по тарифу магазина</span></div>
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4"><span className="font-semibold">Итого</span><span className="text-2xl font-extrabold">{money(total)}</span></div>
        {groups.length > 1 && <p className="mt-3 text-sm text-muted">Заказ уйдёт в {groups.length} магазина, каждый доставит свою часть.</p>}
        <Link href="/checkout" className="btn btn-lg mt-5 w-full">Перейти к оформлению</Link>
      </aside>
    </div>
  );
}
