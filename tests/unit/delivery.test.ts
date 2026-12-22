import { describe, expect, it } from "vitest";
import { addDays, almatyDay, availableSlots, deliveryError, firstDeliveryDay } from "../../src/lib/delivery";

/** Момент по времени Алматы (UTC+5). */
const at = (day: string, time: string) => new Date(`${day}T${time}:00+05:00`);
const D = "2026-12-22";

describe("интервалы доставки", () => {
  it("на сегодня остаются только интервалы, которые ещё не начались", () => {
    expect(availableSlots(D, at(D, "08:59"))).toHaveLength(4);
    expect(availableSlots(D, at(D, "09:00"))).toEqual(["12:00–15:00", "15:00–18:00", "18:00–21:00"]);
    expect(availableSlots(D, at(D, "14:30"))).toEqual(["15:00–18:00", "18:00–21:00"]);
    expect(availableSlots(D, at(D, "18:00"))).toEqual([]);
  });
  it("на завтра доступны все, на вчера — ни одного", () => {
    expect(availableSlots("2026-12-23", at(D, "20:00"))).toHaveLength(4);
    expect(availableSlots("2026-12-21", at(D, "00:01"))).toEqual([]);
  });
  it("вечером первый день доставки — завтра, в том числе через границу года", () => {
    expect(firstDeliveryDay(at(D, "17:59"))).toBe(D);
    expect(firstDeliveryDay(at(D, "18:00"))).toBe("2026-12-23");
    expect(firstDeliveryDay(at("2026-12-31", "22:00"))).toBe("2027-01-01");
  });
  it("день считается по Алматы, а не по UTC", () => {
    expect(almatyDay(new Date("2026-12-22T19:30:00Z"))).toBe("2026-12-23");
    expect(addDays("2026-12-31", 60)).toBe("2027-03-01");
  });
});

describe("проверка доставки на сервере", () => {
  const now = at(D, "14:30");
  it("пропускает будущий интервал", () => {
    expect(deliveryError(D, "15:00–18:00", now)).toBeNull();
    expect(deliveryError("2026-12-23", "09:00–12:00", now)).toBeNull();
  });
  it("отклоняет прошедший интервал и прошедшую дату", () => {
    expect(deliveryError(D, "09:00–12:00", now)).toMatch(/время/);
    expect(deliveryError(D, "12:00–15:00", now)).toMatch(/время/);
    expect(deliveryError("2026-12-21", "18:00–21:00", now)).toBe("Дата доставки уже прошла");
  });
  it("отклоняет выдуманный интервал и несуществующую дату", () => {
    expect(deliveryError("2026-12-23", "03:00–04:00", now)).toBe("Выберите время доставки из списка");
    expect(deliveryError("2026-13-45", "09:00–12:00", now)).toBe("Выберите дату");
    expect(deliveryError("2027-02-30", "09:00–12:00", now)).toBe("Выберите дату");
  });
});
