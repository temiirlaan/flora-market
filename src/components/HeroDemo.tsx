"use client";

import { useState } from "react";
import { BouquetCanvas } from "./BouquetCanvas";
import { useDict } from "@/lib/i18n/client";
import type { CatalogItem, Composition } from "@/lib/types";

/** Живой мини-конструктор на главной: можно поменять обёртку и увидеть результат. */
export function HeroDemo({ items, composition }: { items: CatalogItem[]; composition: Composition }) {
  const [c, setC] = useState(composition);
  const t = useDict();
  const wrappers = items.filter((i) => i.kind === "wrapper");
  return (
    <div className="overflow-hidden rounded-[28px] border border-line bg-[radial-gradient(circle_at_50%_35%,#ffffff_0%,#fde9e4_75%)]">
      <div className="mx-auto max-w-[460px]">
        <BouquetCanvas composition={c} items={items} label={t.home.demoLabel} />
      </div>
      <div className="border-t border-line bg-paper p-4">
        <p className="mb-2 text-[13px] font-semibold text-muted">{t.home.tryWrapper}</p>
        <div className="flex flex-wrap gap-2">
          {wrappers.map((w) => (
            <button key={w.id} type="button" className="chip h-8 px-3 text-[13px]" aria-pressed={c.wrapperId === w.id} onClick={() => setC({ ...c, wrapperId: w.id })}>
              <span className="swatch" style={{ background: w.color }} />
              {w.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
