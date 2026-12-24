import { describe, expect, it } from "vitest";
import { bouquetTop } from "../../src/lib/bouquet-render";
import { balloonSpots } from "../../src/lib/gift-render";
import { sceneInput } from "../../src/lib/scene-render";
import type { CatalogItem, ItemKind } from "../../src/lib/types";

const item = (id: string, kind: ItemKind): CatalogItem => ({ id, kind, name: id, price: 1, color: "#ffffff", options: { text: id }, isStandard: false, photo: null });
const empty = { flowers: {}, wrapperId: null, ribbonId: null, doubleLayer: false };

describe("расстановка на картинке", () => {
  it("одиночный шар без букета и торта висит по центру, а рядом с букетом — сбоку", () => {
    expect(balloonSpots(1, 600, true)[0].x).toBe(300);
    expect(balloonSpots(1, 600)[0].x).toBeLessThan(200);
  });
  it("чем больше цветов, тем выше край букета, и он не выходит за холст", () => {
    const tops = [1, 9, 51, 151].map(bouquetTop);
    expect([...tops].sort((a, b) => b - a)).toEqual(tops);
    expect(tops[3]).toBeGreaterThan(0);
  });
  it("если всё не поместится, первыми рисуются шары разных видов", () => {
    const s = sceneInput({ ...empty, extras: { a: 12, b: 1 } }, [item("a", "balloon"), item("b", "balloon")], () => null);
    expect(s.balloons.slice(0, 2).map((b) => b.text)).toEqual(["a", "b"]);
  });
});
