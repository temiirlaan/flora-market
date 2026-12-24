/** Тарифы магазинов. Цены, лимиты и сроки меняются только здесь. */
export const PLANS = {
  /** maxBouquets: сколько готовых букетов и тортов видно на витрине (null — без лимита). rank: место в каталоге. */
  standard: { title: "Стандарт", price: 9_900, maxBouquets: 15, postcards: false, rank: 0, promoted: false },
  pro: { title: "Про", price: 19_900, maxBouquets: 60, postcards: true, rank: 1, promoted: false },
  max: { title: "Макс", price: 39_900, maxBouquets: null, postcards: true, rank: 2, promoted: true },
} as const satisfies Record<string, { title: string; price: number; maxBouquets: number | null; postcards: boolean; rank: number; promoted: boolean }>;

export type PlanKey = keyof typeof PLANS;
export const PLAN_KEYS = Object.keys(PLANS) as PlanKey[];

/** Оплаченный период и бесплатный первый месяц, дней. */
export const PERIOD_DAYS = 30;
export const TRIAL_DAYS = 30;
/** За сколько дней до конца напоминать и сколько дней магазин ещё виден после него. */
export const REMIND_DAYS = 7;
export const GRACE_DAYS = 3;

const DAY = 864e5;
export const addDays = (d: Date, days: number) => new Date(d.getTime() + days * DAY);

type Sub = { status: string; plan: PlanKey; paidUntil: Date | null };

/** Виден ли магазин покупателям: опубликован и тариф не просрочен. */
export function isShopOpen(s: Pick<Sub, "status" | "paidUntil">, now = new Date()) {
  return s.status === "active" && (!s.paidUntil || addDays(s.paidUntil, GRACE_DAYS) > now);
}

/** Состояние срока: ok — всё в порядке, soon — пора продлить, grace — срок вышел, но магазин ещё виден, expired — скрыт. */
export function planState(paidUntil: Date | null, now = new Date()): "ok" | "soon" | "grace" | "expired" {
  if (!paidUntil || paidUntil > addDays(now, REMIND_DAYS)) return "ok";
  if (paidUntil > now) return "soon";
  return addDays(paidUntil, GRACE_DAYS) > now ? "grace" : "expired";
}

/**
 * До какой даты будет оплачен магазин после подтверждения платежа.
 * Остаток на том же тарифе сохраняется. При смене тарифа он пересчитывается по цене,
 * чтобы нельзя было накопить дни на дешёвом тарифе и перейти с ними на дорогой.
 * Бесплатный месяц при переходе на тариф дешевле не растягивается.
 */
export function nextPaidUntil(s: Omit<Sub, "status">, plan: PlanKey, trial: boolean, now = new Date()) {
  const left = Math.max(0, (s.paidUntil?.getTime() ?? 0) - now.getTime());
  const converted = Math.round((left * PLANS[s.plan].price) / PLANS[plan].price);
  return addDays(new Date(now.getTime() + (trial ? Math.min(left, converted) : converted)), PERIOD_DAYS);
}

export const planDate = (d: Date) => d.toLocaleDateString("ru-RU", { timeZone: "Asia/Almaty", day: "numeric", month: "long", year: "numeric" }).replace(/\s?г\.$/, "");
