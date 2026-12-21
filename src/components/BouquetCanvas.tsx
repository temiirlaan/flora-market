"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { CANVAS_H, CANVAS_W, loadImage, renderBouquet, toPreview, type RenderInput } from "@/lib/bouquet-render";
import type { CatalogItem, Composition } from "@/lib/types";
import { useDict } from "@/lib/i18n/client";

export type BouquetCanvasHandle = { snapshot: () => string | null };

type Props = { composition: Composition; items: CatalogItem[]; className?: string; label?: string };

export const BouquetCanvas = forwardRef<BouquetCanvasHandle, Props>(function BouquetCanvas({ composition, items, className, label }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [imgs, setImgs] = useState<Record<string, HTMLImageElement | null>>({});
  const t = useDict().builder;

  const used = useMemo(() => {
    const ids = new Set(Object.keys(composition.flowers).filter((k) => composition.flowers[k] > 0));
    if (composition.wrapperId) ids.add(composition.wrapperId);
    if (composition.ribbonId) ids.add(composition.ribbonId);
    return items.filter((i) => ids.has(i.id));
  }, [composition, items]);

  useEffect(() => {
    let alive = true;
    const urls = used.map((i) => i.photo?.url).filter((u): u is string => !!u && !(u in imgs));
    if (!urls.length) return;
    Promise.all(urls.map((u) => loadImage(u).then((im) => [u, im] as const))).then((pairs) => {
      if (alive) setImgs((prev) => ({ ...prev, ...Object.fromEntries(pairs) }));
    });
    return () => { alive = false; };
  }, [used, imgs]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== CANVAS_W * dpr) { c.width = CANVAS_W * dpr; c.height = CANVAS_H * dpr; }
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const byId = new Map(items.map((i) => [i.id, i]));
    const img = (i?: CatalogItem) => (i?.photo?.url ? imgs[i.photo.url] ?? null : null);
    const w = composition.wrapperId ? byId.get(composition.wrapperId) : undefined;
    const r = composition.ribbonId ? byId.get(composition.ribbonId) : undefined;
    const input: RenderInput = {
      flowers: Object.entries(composition.flowers)
        .map(([id, count]) => ({ it: byId.get(id), count }))
        .filter((x) => x.it && x.count > 0)
        .map(({ it, count }) => ({ id: it!.id, color: it!.color, count, img: img(it) })),
      wrapper: w ? { color: w.color, transparent: w.isStandard, img: w.isStandard ? null : img(w) } : null,
      ribbon: r ? { color: r.color, img: img(r) } : null,
      doubleLayer: composition.doubleLayer,
      text: { empty: t.canvasEmpty, tooMany: t.canvasMore, color: getComputedStyle(c).getPropertyValue("--color-muted").trim() || "#76574f" },
    };
    renderBouquet(ctx, input);
  }, [composition, items, imgs, t]);

  useImperativeHandle(ref, () => ({
    snapshot() {
      const c = canvas.current;
      if (!c) return null;
      return toPreview(c);
    },
  }));

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={label ?? "Предпросмотр букета"}
      className={className}
      style={{ width: "100%", height: "auto", aspectRatio: `${CANVAS_W} / ${CANVAS_H}`, display: "block" }}
    />
  );
});
