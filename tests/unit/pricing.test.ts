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
  it("не берёт плату за обёртку и ленту, если цветов нет: их не видно ни на картинке, ни в составе", () => {
    const c = { flowers: {}, wrapperId: "kraft", ribbonId: "bow", doubleLayer: true, extras: { rose: 1 } };
    expect(compositionPrice(c, items, 400)).toBe(900);
    expect(compositionPrice({ ...c, flowers: { rose: 0 } }, items, 400)).toBe(900);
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

describe("торт и аксессуары", () => {
  const goods = [
    ...items, { id: "t24", price: 9000 }, { id: "t16", price: 5000 }, { id: "velvet", price: 1200 },
    { id: "cream", price: 800 }, { id: "berries", price: 1500 }, { id: "box", price: 900 }, { id: "bear", price: 4500 },
  ];
  const empty = { flowers: {}, wrapperId: null, ribbonId: null, doubleLayer: false };
  const cake = {
    tiers: [{ tierId: "t24", fillingId: "velvet", coatingId: "cream" }, { tierId: "t16", fillingId: "velvet", coatingId: null }],
    decorIds: ["berries"], boxId: "box", inscription: "Маме",
  };

  it("складывает ярусы с начинкой и покрытием, украшения, упаковку и аксессуары", () => {
    expect(compositionPrice({ ...empty, cake, extras: { bear: 2 } }, goods, 400)).toBe(9000 + 1200 + 800 + 5000 + 1200 + 1500 + 900 + 9000);
  });
  it("украшения и упаковка без ярусов ничего не стоят, чужие и дробные аксессуары не считаются", () => {
    expect(compositionPrice({ ...empty, cake: { ...cake, tiers: [] }, extras: { ghost: 3, bear: 0.5 } }, goods, 400)).toBe(0);
  });
  it("отличает торты по начинке и надписи, но не по порядку украшений", () => {
    const a = { ...empty, cake: { ...cake, decorIds: ["berries", "x"] } };
    expect(sameComposition(a, { ...empty, cake: { ...cake, decorIds: ["x", "berries"] }, extras: {} })).toBe(true);
    expect(sameComposition(a, { ...a, cake: { ...a.cake, inscription: "Папе" } })).toBe(false);
    expect(sameComposition(a, { ...a, extras: { bear: 1 } })).toBe(false);
  });
});
