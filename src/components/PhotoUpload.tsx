"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Props = { shopId: string; target: "item" | "bouquet" | "logo" | "postcard"; targetId?: string; label?: string; compact?: boolean };

/** Кнопка загрузки фото: отправляет файл, ждёт обработку ИИ и обновляет страницу. */
export function PhotoUpload({ shopId, target, targetId = "", label = "Загрузить фото", compact }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<"idle" | "upload" | "process" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function onFile(f: File | undefined) {
    if (!f) return;
    setState("upload"); setMsg("");
    const fd = new FormData();
    fd.append("file", f); fd.append("shopId", shopId); fd.append("target", target); fd.append("targetId", targetId);
    try {
      const r = await fetch("/api/photos", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({ error: "Сервер не ответил" }));
      if (!r.ok) { setState("error"); setMsg(j.error ?? "Не удалось загрузить"); return; }
      setState("process");
      router.refresh();
      for (let i = 0; i < 90; i++) {
        await new Promise((res) => setTimeout(res, 1500));
        const s = await fetch(`/api/photos/${j.id}`).then((x) => x.json()).catch(() => null);
        if (s?.status === "ready") { setState("idle"); router.refresh(); return; }
        if (s?.status === "failed") { setState("error"); setMsg(s.error ?? "Не удалось обработать"); router.refresh(); return; }
      }
      setState("idle"); router.refresh();
    } catch {
      setState("error"); setMsg("Нет соединения");
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  const busy = state === "upload" || state === "process";
  return (
    <span className="inline-flex flex-col gap-1">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="sr" onChange={(e) => onFile(e.target.files?.[0])} tabIndex={-1} aria-hidden />
      <button type="button" className={`btn btn-ghost ${compact ? "btn-sm" : ""}`} disabled={busy} onClick={() => input.current?.click()}>
        {state === "upload" ? "Загружаем…" : state === "process" ? "Обрабатываем фото…" : label}
      </button>
      {state === "error" && <span className="text-xs text-danger" role="alert">{msg}</span>}
    </span>
  );
}
