/** Дата и время доставки. Всё считаем по Алматы (UTC+5), а не по часам браузера или сервера. */
import { DELIVERY_SLOTS } from "./format";

const OFFSET = "+05:00";
const DAY = 864e5;

/** Сегодняшняя дата в Алматы: ГГГГ-ММ-ДД. */
export function almatyDay(now: Date) {
  return new Date(now.getTime() + 5 * 36e5).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number) {
  return new Date(Date.parse(day + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
}

/** Интервалы, которые в этот день ещё не начались. */
export function availableSlots(day: string, now: Date) {
  return DELIVERY_SLOTS.filter((s) => Date.parse(`${day}T${s.slice(0, 5)}:00${OFFSET}`) > now.getTime());
}

/** Ближайший день, на который можно заказать: сегодня или, если интервалы закончились, завтра. */
export function firstDeliveryDay(now: Date) {
  const today = almatyDay(now);
  return availableSlots(today, now).length ? today : addDays(today, 1);
}

/** Почему нельзя доставить в выбранное время; null — можно. */
export function deliveryError(day: string, slot: string, now: Date): string | null {
  const t = Date.parse(day + "T00:00:00Z");
  // 30 февраля Date молча превращает в март, поэтому сверяем дату обратно
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== day) return "Выберите дату";
  if (day < almatyDay(now)) return "Дата доставки уже прошла";
  if (!DELIVERY_SLOTS.includes(slot)) return "Выберите время доставки из списка";
  if (!availableSlots(day, now).includes(slot)) return "Это время доставки уже прошло. Выберите другое";
  return null;
}
