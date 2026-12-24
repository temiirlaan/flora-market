import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { cakeSprites, iconSprites } from "../../src/lib/cake-render";
import frames from "../../src/lib/cake-sprites.json";
import { balloonSprite } from "../../src/lib/gift-render";
import { ITEM_OPTIONS } from "../../src/lib/item-options";

const shapes = Object.keys(ITEM_OPTIONS.cake_tier!.shape!), finishes = Object.keys(ITEM_OPTIONS.cake_coating!.finish!);
const decor = Object.keys(ITEM_OPTIONS.cake_decor!.shape!).map((shape) => ({ shape, color: "#ffffff" }));

const drawn = (name: string) => {
  expect(Object.keys(frames), name).toContain(name);
  expect(existsSync(path.resolve("public/cake", `${name}.webp`)), name).toBe(true);
};

describe("детали торта", () => {
  test("для любой формы, размера, покрытия и украшения есть картинка", () => {
    for (const cut of [true, false]) for (const shape of shapes) for (const finish of finishes) for (const size of [8, 15, 22, 30, 50]) {
      const tiers = [{ size, shape, sponge: "#f3d9a4", filling: null, coating: { color: "#ffffff", finish } }, { size, shape, sponge: "#f3d9a4", filling: null, coating: null }];
      for (const name of cakeSprites({ tiers, decor, box: null, inscription: "", cut })) drawn(name);
    }
  });

  test("для любой коробки есть обе половины, какой бы высоты ни был торт", () => {
    const tier = (size: number) => ({ size, shape: "round", sponge: "#f3d9a4", filling: null, coating: null });
    for (const shape of Object.keys(ITEM_OPTIONS.cake_box!.shape!)) {
      iconSprites("cake_box", shape, "").forEach(drawn);
      for (const sizes of [[8], [20], [50], [24, 16], [12, 12, 12, 12], [30, 22, 14]]) for (const inscription of ["", "С днём рождения"]) {
        const names = cakeSprites({ tiers: sizes.map(tier), decor, box: { shape, color: "#ffffff" }, inscription, cut: true });
        expect(names.filter((n) => n.startsWith("box-"))).toHaveLength(shape === "open" ? 1 : 2);
        names.forEach(drawn);
      }
    }
  });

  test("для любого шара есть картинка", () => {
    const { shape, finish } = ITEM_OPTIONS.balloon!;
    for (const s of Object.keys(shape!)) for (const f of Object.keys(finish!)) {
      expect(balloonSprite({ shape: s, finish: f })).toBe(`balloon-${s}-${f}`);
      drawn(balloonSprite({ shape: s, finish: f }));
    }
  });
});
