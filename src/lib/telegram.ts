import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { money } from "./format";

/**
 * Уведомления магазинам в Telegram через бота.
 * Подключение: магазин открывает ссылку t.me/<бот>?start=<код>, бот получает «/start <код>»
 * и запоминает чат. Код — id магазина + подпись, поэтому отдельная таблица не нужна.
 */

const API = "https://api.telegram.org";

export function telegramConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
  const username = (process.env.TELEGRAM_BOT_USERNAME?.trim() ?? "").replace(/^@/, "");
  return token && username ? { token, username } : null;
}

function sign(shopId: string, token: string) {
  return createHmac("sha256", token).update("connect:" + shopId).digest("base64url").slice(0, 16);
}

/** Код для ссылки подключения: 32 символа id без дефисов + «_» + 16 символов подписи (лимит Telegram — 64). */
export function connectCode(shopId: string, token: string) {
  return `${shopId.replace(/-/g, "")}_${sign(shopId, token)}`;
}

/** Проверяет код из «/start <код>» и возвращает id магазина или null. */
export function parseConnectCode(code: string, token: string): string | null {
  const m = /^([0-9a-f]{32})_([A-Za-z0-9_-]{16})$/.exec(code.trim());
  if (!m) return null;
  const h = m[1];
  const shopId = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  const a = Buffer.from(sign(shopId, token));
  const b = Buffer.from(m[2]);
  return a.length === b.length && timingSafeEqual(a, b) ? shopId : null;
}

/** Секрет для заголовка X-Telegram-Bot-Api-Secret-Token у вебхука. */
export function webhookSecret(token: string) {
  return createHash("sha256").update("webhook:" + token).digest("hex").slice(0, 48);
}

export function connectLink(shopId: string) {
  const cfg = telegramConfig();
  return cfg ? `https://t.me/${cfg.username}?start=${connectCode(shopId, cfg.token)}` : null;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type OrderNotice = {
  number: number;
  total: number;
  deliveryDate: string;
  deliveryTime: string;
  address: string;
  recipientName: string;
  phone: string;
  comment: string;
  items: { title: string; qty: number }[];
  postcardName?: string;
  postcardText?: string;
};

/** Текст сообщения о новом заказе (HTML-разметка Telegram). Ссылка на кабинет — кнопкой, см. linkButton. */
export function orderMessage(o: OrderNotice) {
  const date = new Date(o.deliveryDate + "T12:00:00+05:00").toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "Asia/Almaty" });
  const lines = [
    `🌸 <b>Новый заказ №${o.number}</b> · ${esc(money(o.total))}`,
    "",
    ...o.items.map((i) => `• ${esc(i.title)}${i.qty > 1 ? ` × ${i.qty}` : ""}`),
    ...(o.postcardName ? [`✉️ Открытка: ${esc(o.postcardName)}${o.postcardText ? ` — «${esc(o.postcardText)}»` : ""}`] : []),
    "",
    `🚚 ${esc(date)}, ${esc(o.deliveryTime)}`,
    `📍 ${esc(o.address)}`,
    `👤 ${esc(o.recipientName)}, ${esc(o.phone)}`,
    ...(o.comment ? [`💬 ${esc(o.comment)}`] : []),
  ];
  return lines.join("\n");
}

export type LinkButton = { text: string; url: string };

/**
 * Кнопка-ссылка под сообщением. Telegram принимает в кнопках только публичные адреса:
 * с localhost или IP сообщение целиком отклоняется, поэтому такие адреса пропускаем.
 */
export function linkButton(text: string, url: string | undefined): LinkButton | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    const local = u.hostname === "localhost" || /^[\d.]+$/.test(u.hostname) || !u.hostname.includes(".");
    return (u.protocol === "https:" || u.protocol === "http:") && !local ? { text, url: u.toString() } : undefined;
  } catch {
    return undefined;
  }
}

/** Отправка сообщения. Ошибки не пробрасываем: уведомление не должно ломать заказ. */
export async function sendTelegram(chatId: string, text: string, button?: LinkButton): Promise<boolean> {
  const cfg = telegramConfig();
  if (!cfg || !chatId) return false;
  try {
    const res = await fetch(`${API}/bot${cfg.token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true,
        ...(button ? { reply_markup: { inline_keyboard: [[button]] } } : {}),
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("telegram sendMessage", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (e) {
    console.error("telegram sendMessage", e);
    return false;
  }
}

type Update = { update_id: number; message?: { text?: string; chat: { id: number } } };

/** Достаёт из апдейтов бота подключение для нужного магазина: «/start <код>» → id чата. */
export function findConnect(updates: Update[], shopId: string, token: string): string | null {
  for (const u of [...updates].reverse()) {
    const m = /^\/start(?:@\w+)?\s+(\S+)/.exec(u.message?.text ?? "");
    if (m && parseConnectCode(m[1], token) === shopId) return String(u.message!.chat.id);
  }
  return null;
}

/** Для запуска без вебхука (локально): читаем последние сообщения боту. */
export async function fetchUpdates(): Promise<Update[] | null> {
  const cfg = telegramConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${API}/bot${cfg.token}/getUpdates?allowed_updates=["message"]`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const j = (await res.json()) as { ok: boolean; result: Update[] };
    return j.ok ? j.result : null;
  } catch {
    return null;
  }
}
