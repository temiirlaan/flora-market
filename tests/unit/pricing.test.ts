import { describe, expect, it } from "vitest";
import { compositionPrice, flowerCount, sameComposition } from "../../src/lib/pricing";

const items = [{ id: "rose", price: 900 }, { id: "tulip", price: 500 }, { id: "kraft", price: 500 }, { id: "bow", price: 300 }];

describe("цена букета", () => {
  it("складывает цветы, обёртку, ленту и двойной слой", () => {
    expect(compositionPrice({ flowers: { rose: 3, tulip: 2 }, wrapperId: "kraft", ribbonId: "bow", doubleLayer: true }, items, 400)).toBe(2700 + 1000 + 500 + 300 + 400);
  });
  it("не берёт плату за двойной слой без обёртки и игнорирует чужие позиции", () => {
    expect(compositionPrice({ flowers: { rose: 1, ghost: 5 }, wrapperId: null, ribbonId: null, doubleLayer: true }, items, 400)).toBe(900);
  });
  it("не принимает отрицательное и дробное количество", () => {
    expect(compositionPrice({ flowers: { rose: -2, tulip: 1.5 }, wrapperId: null, ribbonId: null, doubleLayer: false }, items, 0)).toBe(0);
  });
  it("считает цветы и сравнивает составы без учёта порядка и нулей", () => {
    const a = { flowers: { rose: 3, tulip: 0 }, wrapperId: "kraft", ribbonId: null, doubleLayer: false };
    const b = { flowers: { rose: 3 }, wrapperId: "kraft", ribbonId: null, doubleLayer: false };
    expect(flowerCount(a)).toBe(3);
    expect(sameComposition(a, b)).toBe(true);
    expect(sameComposition(a, { ...b, doubleLayer: true })).toBe(false);
  });
});
