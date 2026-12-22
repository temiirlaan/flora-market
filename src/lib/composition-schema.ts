import { z } from "zod";
import { MAX_DECOR, MAX_EXTRA_EACH, MAX_INSCRIPTION, MAX_TIERS } from "./composition";

const id = z.string().uuid();

export const cakeSchema = z.object({
  tiers: z.array(z.object({ tierId: id, fillingId: id.nullable(), coatingId: id.nullable() })).max(MAX_TIERS, `В торте — до ${MAX_TIERS} ярусов`),
  decorIds: z.array(id).max(MAX_DECOR, `Украшений — не больше ${MAX_DECOR} видов`).transform((a) => [...new Set(a)]),
  boxId: id.nullable(),
  inscription: z.string().trim().max(MAX_INSCRIPTION, `Надпись — до ${MAX_INSCRIPTION} символов`),
});
export const extrasSchema = z.record(id, z.number().int().min(0).max(MAX_EXTRA_EACH));

export const compositionSchema = z.object({
  flowers: z.record(id, z.number().int().min(0).max(101)),
  wrapperId: id.nullable(),
  ribbonId: id.nullable(),
  doubleLayer: z.boolean(),
  cake: cakeSchema.nullish(),
  extras: extrasSchema.optional(),
});
