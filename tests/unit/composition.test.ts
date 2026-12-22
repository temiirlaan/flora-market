import { describe, expect, it } from "vitest";
import { cakeStands, fitsCatalog, isEmpty, pruneComposition, sortTiers } from "../../src/lib/composition";
import { cleanOptions } from "../../src/lib/item-options";
import { describe as lines } from "../../src/lib/describe";
import type { CatalogItem, Composition } from "../../src/lib/types";

const item = (id: string, kind: CatalogItem["kind"], options = {}): CatalogItem => ({ id, kind, name: id, price: 100, color: "#ffffff", options, isStandard: false, photo: null });
const items = [
  item("rose", "flower"), item("kraft", "wrapper"), item("t16", "cake_tier", { size: 16 }), item("t24", "cake_tier", { size: 24 }),
  item("velvet", "cake_filling"), item("cream", "cake_coating"), item("berries", "cake_decor"), item("box", "cake_box"), item("bear", "toy"),
];
const tier = (tierId: string) => ({ tierId, fillingId: "velvet", coatingId: "cream" });
const cake = (...ids: string[]): Composition => ({
  flowers: {}, wrapperId: null, ribbonId: null, doubleLayer: false,
  cake: { tiers: ids.map(tier), decorIds: ["berries"], boxId: "box", inscription: "Маме" }, extras: { bear: 1 },
});

describe("состав", () => {
  it("принимает торт из товаров магазина", () => expect(fitsCatalog(cake("t24", "t16"), items)).toBe(true));
  it("не принимает товар на чужом месте и неизвестный товар", () => {
    expect(fitsCatalog({ ...cake("t24"), extras: { t24: 1 } }, items)).toBe(false);
    expect(fitsCatalog({ ...cake("t24"), flowers: { kraft: 1 } }, items)).toBe(false);
    expect(fitsCatalog(cake("ghost"), items)).toBe(false);
  });
  it("большой ярус внизу", () => {
    expect(cakeStands(cake("t16", "t24").cake!, items)).toBe(false);
    expect(sortTiers(cake("t16", "t24").cake!.tiers, items).map((t) => t.tierId)).toEqual(["t24", "t16"]);
  });
  it("убирает снятое с продажи", () => {
    const c = pruneComposition(cake("t24", "t16"), items.filter((i) => !["t16", "box", "bear"].includes(i.id)));
    expect(c.cake!.tiers).toHaveLength(1);
    expect(c.cake!.boxId).toBeNull();
    expect(c.extras).toEqual({});
  });
  it("старый букет без новых полей остаётся как был", () => {
    const old = { flowers: { rose: 3 }, wrapperId: "kraft", ribbonId: null, doubleLayer: false };
    expect(pruneComposition(old, items)).toEqual(old);
    expect(lines(old, items)).toEqual(["rose × 3", "Обёртка: kraft"]);
    expect(isEmpty(old)).toBe(false);
  });
  it("описывает торт для магазина и не пишет про обёртку букета", () => {
    expect(lines(cake("t24", "t16"), items)).toEqual([
      "Ярус 1 (нижний): t24, начинка: velvet, покрытие: cream", "Ярус 2: t16, начинка: velvet, покрытие: cream",
      "Украшения: berries", "Надпись: «Маме»", "Упаковка торта: box", "bear × 1",
    ]);
  });
});

describe("настройки товара", () => {
  it("оставляет только допустимое для вида", () => {
    expect(cleanOptions("balloon", { shape: "heart", finish: "вода", text: " Люблю ", size: 5 })).toEqual({ shape: "heart", finish: "matte", text: "Люблю" });
    expect(cleanOptions("cake_tier", { size: "999" })).toEqual({ shape: "round", size: 50 });
    expect(cleanOptions("cake_tier", { size: "" })).toEqual({ shape: "round", size: 20 });
    expect(cleanOptions("flower", { shape: "heart" })).toEqual({});
  });
});
