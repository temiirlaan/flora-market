import { eq } from "drizzle-orm";
import { db } from "@/db";
import { shops } from "@/db/schema";
import { parseConnectCode, sendTelegram, telegramConfig, webhookSecret } from "@/lib/telegram";

/** Вебхук бота. Telegram присылает сюда сообщения; обрабатываем только «/start <код>». */
export async function POST(req: Request) {
  const cfg = telegramConfig();
  if (!cfg) return new Response("not configured", { status: 404 });
  if (req.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret(cfg.token)) return new Response("forbidden", { status: 403 });
  const upd = (await req.json().catch(() => null)) as { message?: { text?: string; chat?: { id?: number } } } | null;
  const text = upd?.message?.text ?? "";
  const chatId = upd?.message?.chat?.id;
  if (!chatId) return Response.json({ ok: true });
  const m = /^\/start(?:@\w+)?(?:\s+(\S+))?/.exec(text);
  if (!m) return Response.json({ ok: true });
  const shopId = m[1] ? parseConnectCode(m[1], cfg.token) : null;
  const shop = shopId ? await db.query.shops.findFirst({ where: eq(shops.id, shopId) }) : undefined;
  if (!shop) {
    await sendTelegram(String(chatId), "Чтобы получать заказы, откройте кабинет магазина → «Уведомления» и нажмите «Подключить Telegram».");
    return Response.json({ ok: true });
  }
  await db.update(shops).set({ notifyTelegramChatId: String(chatId) }).where(eq(shops.id, shop.id));
  await sendTelegram(String(chatId), `Готово! Новые заказы магазина «${shop.name}» будут приходить сюда.`);
  return Response.json({ ok: true });
}
