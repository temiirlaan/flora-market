"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders, supportMessages, supportTickets } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";

export type SupportState = { error?: string; ok?: string } | undefined;

/** Покупатель создаёт обращение. Заказ (если выбран) должен быть его собственным. */
export async function createTicket(_: SupportState, fd: FormData): Promise<SupportState> {
  const t = (await getDict()).tickets;
  const user = await getUser();
  if (!user) return { error: t.loginToWrite };
  const parsed = z.object({
    orderId: z.union([z.literal(""), z.string().uuid()]),
    topic: z.enum(["order", "delivery", "payment", "other"]),
    body: z.string().trim().min(5).max(2000),
  }).safeParse({ orderId: String(fd.get("orderId") ?? ""), topic: String(fd.get("topic") ?? "other"), body: String(fd.get("body") ?? "") });
  if (!parsed.success) return { error: t.errEmpty };
  const d = parsed.data;
  if (d.orderId) {
    const own = await db.query.orders.findFirst({ where: and(eq(orders.id, d.orderId), eq(orders.customerId, user.id)) });
    if (!own) return { error: t.errOrder };
  }
  const number = await db.transaction(async (tx) => {
    const [tk] = await tx.insert(supportTickets).values({ customerId: user.id, orderId: d.orderId || null, topic: d.topic }).returning();
    await tx.insert(supportMessages).values({ ticketId: tk.id, authorId: user.id, fromStaff: false, body: d.body });
    return tk.number;
  });
  revalidatePath("/support");
  revalidatePath("/admin", "layout");
  redirect(`/support/${number}?created=1`);
}

/** Ответ в обращении: покупатель — в своём, админ — в любом. Ответ админа ставит статус «Есть ответ». */
export async function replyTicket(ticketId: string, _: SupportState, fd: FormData): Promise<SupportState> {
  const t = (await getDict()).tickets;
  const user = await getUser();
  if (!user) return { error: t.loginToWrite };
  const body = String(fd.get("body") ?? "").trim();
  if (body.length < 2 || body.length > 2000) return { error: t.errEmpty };
  const tk = await db.query.supportTickets.findFirst({ where: eq(supportTickets.id, ticketId) });
  const staff = user.role === "admin";
  if (!tk || (!staff && tk.customerId !== user.id)) return { error: t.errOrder };
  if (tk.status === "closed") return { error: t.errClosed };
  await db.transaction(async (tx) => {
    await tx.insert(supportMessages).values({ ticketId, authorId: user.id, fromStaff: staff, body });
    await tx.update(supportTickets).set({ status: staff ? "answered" : "open", updatedAt: new Date() }).where(eq(supportTickets.id, ticketId));
  });
  revalidatePath(`/support/${tk.number}`);
  revalidatePath("/admin", "layout");
  return { ok: "ok" };
}

export async function closeTicket(ticketId: string): Promise<void> {
  const user = await getUser();
  if (!user) return;
  const tk = await db.query.supportTickets.findFirst({ where: eq(supportTickets.id, ticketId) });
  if (!tk || (user.role !== "admin" && tk.customerId !== user.id)) return;
  await db.update(supportTickets).set({ status: "closed", updatedAt: new Date() }).where(eq(supportTickets.id, ticketId));
  revalidatePath(`/support/${tk.number}`);
  revalidatePath("/admin", "layout");
}
