import "server-only";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// Локальное хранилище. Для продакшена можно заменить на S3/MinIO с тем же интерфейсом.
export const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR ?? "./storage");

function safe(rel: string) {
  const p = path.resolve(STORAGE_DIR, rel);
  if (!p.startsWith(STORAGE_DIR + path.sep)) throw new Error("bad path");
  return p;
}

export async function saveFile(dir: string, ext: string, data: Buffer) {
  const rel = path.posix.join(dir, `${randomUUID()}.${ext}`);
  const abs = safe(rel);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, data);
  return rel;
}

export async function readStored(rel: string) {
  return readFile(safe(rel));
}

export async function removeStored(rel: string | null | undefined) {
  if (!rel) return;
  try { await unlink(safe(rel)); } catch { /* уже удалён */ }
}

export const fileUrl = (rel: string | null | undefined) => (rel ? `/api/files/${rel}` : null);
