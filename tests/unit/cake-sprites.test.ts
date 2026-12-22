import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { cakeSprites } from "../../src/lib/cake-render";
import frames from "../../src/lib/cake-sprites.json";
import { ITEM_OPTIONS } from "../../src/lib/item-options";

const shapes = Object.keys(ITEM_OPTIONS.cake_tier!.shape!), finishes = Object.keys(ITEM_OPTIONS.cake_coating!.finish!);
const decor = Object.keys(ITEM_OPTIONS.cake_decor!.shape!).map((shape) => ({ shape, color: "#ffffff" }));

describe("детали торта", () => {
  test("для любой формы, размера, покрытия и украшения есть картинка", () => {
    for (const cut of [true, false]) for (const shape of shapes) for (const finish of finishes) for (const size of [8, 15, 22, 30, 50]) {
      const tiers = [{ size, shape, sponge: "#f3d9a4", filling: null, coating: { color: "#ffffff", finish } }, { size, shape, sponge: "#f3d9a4", filling: null, coating: null }];
      for (const name of cakeSprites({ tiers, decor, box: null, inscription: "", cut })) {
        expect(Object.keys(frames), name).toContain(name);
        expect(existsSync(path.resolve("public/cake", `${name}.webp`)), name).toBe(true);
      }
    }
  });
});
