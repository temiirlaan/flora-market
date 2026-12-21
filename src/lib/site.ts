/** Общие настройки сайта. Название приложения пока рабочее — меняется здесь в одном месте. */
export const APP_NAME = "Flora";

/** Номер WhatsApp для заявок продавцов и поддержки (только цифры, с кодом страны). */
export const WHATSAPP_PHONE = "77073959997";

export const waLink = (text: string) => `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;

export const SELLER_WA_LINK = waLink(`Здравствуйте, хочу стать продавцом в приложении «${APP_NAME}»`);
export const SUPPORT_WA_LINK = waLink(`Здравствуйте, у меня вопрос по приложению «${APP_NAME}»`);

/** Шаблонные контакты — замените на настоящие перед запуском. */
export const CONTACTS = {
  phone: "+7 707 395 99 97",
  email: "hello@flora.kz",
  address: "Алматы, пр. Абая, 10, офис 5",
  hours: "Ежедневно с 9:00 до 21:00",
};
