import { describe, expect, it } from "vitest";
import { addDays, isShopOpen, nextPaidUntil, planState } from "../../src/lib/plans";

const now = new Date("2026-12-24T10:00:00Z");
const inDays = (n: number) => addDays(now, n);
const daysLeft = (d: Date) => Math.round(((d.getTime() - now.getTime()) / 864e5) * 10) / 10;

describe("тариф магазина", () => {
  it("показывает магазин ещё 3 дня после окончания срока, потом скрывает", () => {
    expect(isShopOpen({ status: "active", paidUntil: inDays(1) }, now)).toBe(true);
    expect(isShopOpen({ status: "active", paidUntil: inDays(-2.9) }, now)).toBe(true);
    expect(isShopOpen({ status: "active", paidUntil: inDays(-3) }, now)).toBe(false);
    expect(isShopOpen({ status: "active", paidUntil: null }, now)).toBe(true);
    expect(isShopOpen({ status: "hidden", paidUntil: inDays(20) }, now)).toBe(false);
  });
  it("напоминает за 7 дней", () => {
    expect(planState(inDays(8), now)).toBe("ok");
    expect(planState(inDays(7), now)).toBe("soon");
    expect(planState(inDays(-1), now)).toBe("grace");
    expect(planState(inDays(-4), now)).toBe("expired");
    expect(planState(null, now)).toBe("ok");
  });
  it("продлевает тот же тариф с сохранением остатка, просроченный — с сегодняшнего дня", () => {
    expect(daysLeft(nextPaidUntil({ plan: "pro", paidUntil: inDays(10) }, "pro", false, now))).toBe(40);
    expect(daysLeft(nextPaidUntil({ plan: "pro", paidUntil: inDays(-20) }, "pro", false, now))).toBe(30);
    expect(daysLeft(nextPaidUntil({ plan: "pro", paidUntil: null }, "standard", false, now))).toBe(30);
  });
  it("при смене тарифа пересчитывает остаток по цене", () => {
    expect(daysLeft(nextPaidUntil({ plan: "standard", paidUntil: inDays(300) }, "max", false, now))).toBe(104.4);
    expect(daysLeft(nextPaidUntil({ plan: "max", paidUntil: inDays(10) }, "standard", false, now))).toBe(70.3);
  });
  it("не растягивает бесплатный месяц при переходе на тариф дешевле", () => {
    expect(daysLeft(nextPaidUntil({ plan: "pro", paidUntil: inDays(20) }, "standard", true, now))).toBe(50);
    expect(daysLeft(nextPaidUntil({ plan: "pro", paidUntil: inDays(20) }, "max", true, now))).toBe(40);
  });
});
