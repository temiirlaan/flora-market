"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { CANVAS_H, CANVAS_W, loadImage, renderScene, sceneInput, toPreview } from "@/lib/scene-render";
import type { CatalogItem, Composition } from "@/lib/types";
import { useDict } from "@/lib/i18n/client";

export type BouquetCanvasHandle = { snapshot: () => string | null };

type Props = { composition: Composition; items: CatalogItem[]; className?: string; label?: string; /** Показать вырез в торте. */ cut?: boolean; empty?: string };

export const BouquetCanvas = forwardRef<BouquetCanvasHandle, Props>(function BouquetCanvas({ composition, items, className, label, cut = true, empty }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [imgs, setImgs] = useState<Record<string, HTMLImageElement | null>>({});
  const t = useDict().builder;

  const urls = useMemo(() => {
    const need = new Set<string>();
    sceneInput(composition, items, (u) => { need.add(u); return null; });
    return [...need];
  }, [composition, items]);

  useEffect(() => {
    let alive = true;
    const missing = urls.filter((u) => !(u in imgs));
    if (!missing.length) return;
    Promise.all(missing.map((u) => loadImage(u).then((im) => [u, im] as const))).then((pairs) => {
      if (alive) setImgs((prev) => ({ ...prev, ...Object.fromEntries(pairs) }));
    });
    return () => { alive = false; };
  }, [urls, imgs]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== CANVAS_W * dpr) { c.width = CANVAS_W * dpr; c.height = CANVAS_H * dpr; }
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderScene(ctx, {
      ...sceneInput(composition, items, (u) => imgs[u] ?? null, cut),
      text: { empty: empty ?? t.canvasEmpty, tooMany: t.canvasMore, color: getComputedStyle(c).getPropertyValue("--color-muted").trim() || "#76574f" },
    });
  }, [composition, items, imgs, t, cut, empty]);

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
