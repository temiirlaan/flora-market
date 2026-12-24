"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CANVAS_H, CANVAS_W, loadImage, renderScene, sceneInput } from "@/lib/scene-render";
import type { CatalogItem, Composition } from "@/lib/types";
import { useDict } from "@/lib/i18n/client";

type Props = { composition: Composition; items: CatalogItem[]; className?: string; label?: string; /** Показать вырез в торте. */ cut?: boolean; empty?: string };

export function BouquetCanvas({ composition, items, className, label, cut = true, empty }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawn = useRef(false);
  const [imgs, setImgs] = useState<Record<string, HTMLImageElement | null>>({});
  const t = useDict().builder;

  const urls = useMemo(() => {
    const need = new Set<string>();
    sceneInput(composition, items, (u) => { need.add(u); return null; }, cut);
    return [...need];
  }, [composition, items, cut]);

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
    // пока догружаются новые детали, оставляем прежнюю картинку, чтобы торт не мигал
    if (drawn.current && urls.some((u) => !(u in imgs))) return;
    drawn.current = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (c.width !== CANVAS_W * dpr) { c.width = CANVAS_W * dpr; c.height = CANVAS_H * dpr; }
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderScene(ctx, {
      ...sceneInput(composition, items, (u) => imgs[u] ?? null, cut),
      text: { empty: empty ?? t.canvasEmpty, tooMany: t.canvasMore, hidden: t.canvasHidden, color: getComputedStyle(c).getPropertyValue("--color-muted").trim() || "#76574f" },
    });
  }, [composition, items, urls, imgs, t, cut, empty]);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={label ?? "Предпросмотр букета"}
      className={className}
      style={{ width: "100%", height: "auto", aspectRatio: `${CANVAS_W} / ${CANVAS_H}`, display: "block" }}
    />
  );
}
