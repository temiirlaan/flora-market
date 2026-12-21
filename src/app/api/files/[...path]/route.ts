import { readStored } from "@/lib/storage";

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };

// Оригиналы фото наружу не отдаём — только обработанные файлы и превью заказов.
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  if (!parts.length || !["processed", "orders"].includes(parts[0]) || parts.some((p) => p.includes(".."))) {
    return new Response("Not found", { status: 404 });
  }
  const rel = parts.join("/");
  try {
    const data = await readStored(rel);
    const ext = rel.split(".").pop()!.toLowerCase();
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
