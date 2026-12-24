export const money = (n: number) => `${Math.round(n).toLocaleString("ru-RU").replace(/,/g, " ")} ₸`;

export const CATEGORIES = {
  flowers: { title: "Цветочные", short: "Букеты и композиции", active: true },
  cakes: { title: "Кондитерские", short: "Торты, бенто, десерты", active: true },
  bakery: { title: "Выпечка", short: "Пироги, эклеры, наборы", active: false },
  other: { title: "Другие", short: "Подарки и шары", active: false },
} as const;
export type CategoryKey = keyof typeof CATEGORIES;

export const ORDER_STATUS: Record<string, { label: string; tone: "new" | "work" | "done" | "bad" }> = {
  new: { label: "Новый", tone: "new" },
  accepted: { label: "Принят", tone: "work" },
  in_progress: { label: "Собирается", tone: "work" },
  delivering: { label: "Доставляется", tone: "work" },
  completed: { label: "Выполнен", tone: "done" },
  rejected: { label: "Отклонён магазином", tone: "bad" },
  cancelled: { label: "Отменён", tone: "bad" },
};

/** Оплата тарифа магазином. */
export const PLAN_PAYMENT_STATUS = {
  pending: { label: "На проверке", tone: "work" },
  confirmed: { label: "Подтверждена", tone: "done" },
  rejected: { label: "Не найдена", tone: "bad" },
} as const;

/** Способы оплаты. available: false — показываем как «скоро», пока не подключён платёжный сервис. */
export const PAYMENT_METHODS = {
  cash: { label: "Наличными курьеру", short: "наличными при получении", available: true },
  card: { label: "Банковской картой", short: "картой", available: false },
  apple_pay: { label: "Apple Pay", short: "Apple Pay", available: false },
  google_pay: { label: "Google Pay", short: "Google Pay", available: false },
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export const DELIVERY_SLOTS = ["09:00–12:00", "12:00–15:00", "15:00–18:00", "18:00–21:00"];

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export function slugify(s: string) {
  const map: Record<string, string> = { а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"e",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"c",ч:"ch",ш:"sh",щ:"sch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya",ә:"a",ғ:"g",қ:"k",ң:"n",ө:"o",ұ:"u",ү:"u",һ:"h",і:"i" };
  return s.toLowerCase().split("").map((c) => map[c] ?? c).join("").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "shop";
}
