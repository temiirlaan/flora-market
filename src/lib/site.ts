/** Общие настройки сайта. Название приложения пока рабочее — меняется здесь в одном месте. */
export const APP_NAME = "Flora";

/** Номер WhatsApp для заявок продавцов и поддержки (только цифры, с кодом страны). */
export const WHATSAPP_PHONE = "77073959997";

export const waLink = (text: string) => `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;

import type { Dict } from "./i18n/dict";
export const sellerWaLink = (t: Dict) => waLink(t.sellerWa(APP_NAME));
export const supportWaLink = (t: Dict) => waLink(t.supportWa(APP_NAME));

/** Шаблонные контакты — замените на настоящие перед запуском. */
export const CONTACTS = {
  phone: "+7 707 395 99 97",
  email: "hello@flora.kz",
};

/** Куда магазины переводят оплату тарифа. Пусто — в кабинете предложим запросить реквизиты в WhatsApp. */
export const PLAN_PAYMENT = {
  kaspiPhone: "",
  recipient: "",
};
