/*
  Собирает картинку целиком: букет, торт, шары и игрушки на одном столе.
  Шары — сзади и сверху, игрушки — спереди, главное (букет или торт) уменьшается, чтобы всем хватило места.
*/
import { bouquetTop, CANVAS_H, CANVAS_W, MAX_DRAWN, renderBouquet, type BouquetInput } from "./bouquet-render";
import { boxIcon, cakeSprites, coatingIcon, decorIcon, iconSprites, renderCake, type CakeInput } from "./cake-render";
import { type Sprites, spriteUrl } from "./cake-sprites";
import { type Ctx, shade } from "./draw";
import { balloonSprite, balloonSpots, balloonStrings, drawBalloon, drawToy, type RenderBalloon, type RenderToy } from "./gift-render";
import type { CatalogItem, Composition } from "./types";

export { CANVAS_H, CANVAS_W };

const FLOOR = 690;
const MAX_BALLOONS = 11;

/** Подписи на холсте (язык и цвет темы). */
export type SceneText = { empty: string; tooMany: (shown: number, total: number) => string; /** Сколько игрушек и шаров не поместилось. */ hidden: (n: number) => string; color: string };
export type SceneInput = {
  bouquet: BouquetInput | null;
  cake: CakeInput | null;
  balloons: RenderBalloon[];
  toys: RenderToy[];
  /** Детали торта, коробки и шары. */
  sprites: Sprites;
  text?: SceneText;
};

type GetImage = (url: string) => HTMLImageElement | null;

/** Состав и каталог → что рисовать. */
export function sceneInput(c: Composition, items: CatalogItem[], image: GetImage, cut = true): SceneInput {
  const byId = new Map(items.map((i) => [i.id, i]));
  const get = (id?: string | null) => (id ? byId.get(id) : undefined);
  const img = (i?: CatalogItem) => (i?.photo ? image(i.photo.url) : null);
  const flowers = Object.entries(c.flowers).flatMap(([id, count]) => {
    const it = get(id);
    return it && count > 0 ? [{ id, color: it.color, count, img: img(it) }] : [];
  });
  const w = get(c.wrapperId), r = get(c.ribbonId), box = get(c.cake?.boxId);
  const tiers = (c.cake?.tiers ?? []).flatMap((t) => {
    const it = get(t.tierId), coat = get(t.coatingId);
    return it ? [{
      size: it.options.size ?? 20, shape: it.options.shape ?? "round", sponge: it.color, filling: get(t.fillingId)?.color ?? null,
      coating: coat ? { color: coat.color, finish: coat.options.finish ?? "smooth" } : null,
    }] : [];
  });
  // по одному каждого вида, потом по второму: если всё не поместится, на картинке будут все выбранные виды
  const extras = Object.entries(c.extras ?? {}).flatMap(([id, n]) => {
    const it = get(id);
    return it && n > 0 ? Array.from({ length: n }, (_, turn) => ({ it, turn })) : [];
  }).sort((a, b) => a.turn - b.turn).map((e) => e.it);
  const cake = tiers.length ? {
    tiers, cut, inscription: c.cake!.inscription,
    decor: c.cake!.decorIds.flatMap((id) => { const it = get(id); return it ? [{ shape: it.options.shape ?? "berries", color: it.color, img: img(it) }] : []; }),
    box: box ? { shape: box.options.shape ?? "window", color: box.color } : null,
  } : null;
  const balloons = extras.filter((i) => i.kind === "balloon").map((i) => ({ shape: i.options.shape ?? "round", finish: i.options.finish ?? "matte", color: i.color, text: i.options.text, img: img(i), photo: !!i.photo }));
  const names = new Set([...(cake ? cakeSprites(cake) : []), ...balloons.filter((b) => !b.photo).map(balloonSprite)]);
  const sprites: Sprites = Object.fromEntries([...names].map((n) => [n, image(spriteUrl(n))]));
  return {
    sprites, balloons,
    bouquet: flowers.length ? {
      flowers, doubleLayer: c.doubleLayer,
      wrapper: w ? { color: w.color, transparent: w.isStandard, img: w.isStandard ? null : img(w) } : null,
      ribbon: r ? { color: r.color, img: img(r) } : null,
    } : null,
    cake: cake && { ...cake, sprites },
    toys: extras.filter((i) => i.kind === "toy").map((i) => ({ color: i.color, img: img(i) })),
  };
}

function label(ctx: Ctx, text: string, x: number, y: number, size: number, color: string) {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px 'Nunito Variable', system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(text, x, y);
}

/** Места игрушек: [x, высота]. Крупные по краям, следующие поменьше и ближе к середине. */
const TOY_SPOTS: [number, number][] = [[505, 170], [95, 170], [405, 118], [195, 118]];

export function renderScene(ctx: Ctx, s: SceneInput) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  // мягкая тень на «столе»
  ctx.save();
  ctx.translate(CANVAS_W / 2, FLOOR);
  ctx.scale(1, 0.12);
  const floor = ctx.createRadialGradient(0, 0, 0, 0, 0, 230);
  floor.addColorStop(0, "rgba(40,20,40,0.22)");
  floor.addColorStop(1, "rgba(40,20,40,0)");
  ctx.fillStyle = floor;
  ctx.beginPath();
  ctx.arc(0, 0, 230, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const main = [s.bouquet, s.cake].filter(Boolean).length;
  const balloons = s.balloons.slice(0, MAX_BALLOONS);
  const spots = balloonSpots(balloons.length, CANVAS_W, !main && !s.toys.length);
  const skyline = spots.length ? Math.max(...spots.map((b) => b.y + b.r * 0.55)) : 40; // ниже этой линии — букет и торт
  const both = main === 2;
  const toys = s.toys.slice(0, TOY_SPOTS.length);
  const hidden = s.balloons.length - balloons.length + s.toys.length - toys.length;
  const cakeX = both ? 415 : toys.length === 1 ? 225 : CANVAS_W / 2;
  if (balloons.length) {
    balloonStrings(ctx, balloons, spots, { x: s.cake && !both ? cakeX : CANVAS_W / 2, y: main ? 560 : 640 });
    balloons.forEach((b, i) => drawBalloon(ctx, s.sprites, b, spots[i].x, spots[i].y, spots[i].r));
  }

  const stems = s.bouquet?.flowers.reduce((a, f) => a + f.count, 0) ?? 0;
  if (s.bouquet) {
    const k = Math.min(both ? 0.62 : 1, balloons.length ? (FLOOR - skyline) / (FLOOR - bouquetTop(stems)) : 1);
    ctx.save();
    ctx.translate(both ? 180 : CANVAS_W / 2, FLOOR);
    ctx.scale(k, k);
    ctx.translate(-CANVAS_W / 2, -FLOOR);
    renderBouquet(ctx, s.bouquet);
    ctx.restore();
  }
  if (s.cake) {
    const narrow = toys.length ? (toys.length > 1 ? 350 : 380) : 500;
    renderCake(ctx, s.cake, {
      cx: cakeX,
      floor: FLOOR + 4,
      maxW: both ? 330 : narrow,
      maxH: FLOOR - skyline,
    });
  }
  if (toys.length) {
    // без букета и торта игрушки — главные герои: крупно и по центру
    const alone = !main;
    const h = Math.min(330, 520 / toys.length);
    const place = toys.map((t, i) => (alone
      ? { t, x: CANVAS_W / 2 + (i - (toys.length - 1) / 2) * h, h }
      : { t, x: TOY_SPOTS[i][0], h: TOY_SPOTS[i][1] }));
    // дальние (крупные) раньше ближних
    place.sort((a, b) => b.h - a.h).forEach((p, i) => drawToy(ctx, p.t, p.x, FLOOR + (i > 1 && !alone && !hidden ? 14 : 6), p.h));
  }

  const muted = s.text?.color ?? "#76574f";
  if (!main && !balloons.length && !toys.length) label(ctx, s.text?.empty ?? "Добавьте цветы — букет появится здесь", CANVAS_W / 2, 230, 20, muted);
  const notes = [
    stems > MAX_DRAWN && (s.text?.tooMany(MAX_DRAWN, stems) ?? `На картинке ${MAX_DRAWN} из ${stems} цветов`),
    hidden > 0 && (s.text?.hidden(hidden) ?? `Не поместилось игрушек и шаров: ${hidden}`),
  ].filter(Boolean).join(" · ");
  if (notes) label(ctx, notes, CANVAS_W / 2, 716, 15, muted);
}

type IconItem = Pick<CatalogItem, "kind" | "color" | "options">;

/** Торт для значка яруса: один корж со светлым кремом. */
const iconCake = (it: IconItem) => ({
  cut: true, decor: [], box: null, inscription: "",
  tiers: [{ size: 18, shape: it.options.shape ?? "round", sponge: it.color, filling: "#fff6e8", coating: { color: "#fff6ee", finish: "smooth" } }],
});

const iconBalloon = (it: IconItem) => ({ shape: it.options.shape ?? "round", finish: it.options.finish ?? "matte", color: it.color, text: it.options.text });

/** Загружает детали, из которых рисуется значок товара. */
export async function loadIconSprites(it: IconItem): Promise<Sprites> {
  const names = it.kind === "cake_tier" ? cakeSprites(iconCake(it))
    : it.kind === "balloon" ? [balloonSprite(iconBalloon(it))]
    : it.kind === "cake_box" ? iconSprites(it.kind, it.options.shape ?? "window", "")
    : it.kind === "cake_decor" || it.kind === "cake_coating" ? iconSprites(it.kind, it.options.shape ?? "berries", it.options.finish ?? "smooth") : [];
  return Object.fromEntries(await Promise.all(names.map(async (n) => [n, await loadImage(spriteUrl(n))] as const)));
}

/** Значок товара без фото для списков: рисуется так же, как в конструкторе. */
export function renderItemIcon(ctx: Ctx, it: IconItem, size: number, sprites: Sprites) {
  ctx.clearRect(0, 0, size, size);
  const o = it.options;
  if (it.kind === "balloon") return drawBalloon(ctx, sprites, iconBalloon(it), size / 2, size * 0.47, size * 0.37);
  if (it.kind === "toy") return drawToy(ctx, { color: it.color }, size / 2, size * 0.95, size * 0.88);
  if (it.kind === "cake_box") return boxIcon(ctx, sprites, { shape: o.shape ?? "window", color: it.color }, size);
  if (it.kind === "cake_decor") return decorIcon(ctx, sprites, { shape: o.shape ?? "berries", color: it.color }, size);
  if (it.kind === "cake_coating") return coatingIcon(ctx, sprites, it.color, o.finish ?? "smooth", size);
  if (it.kind === "cake_tier") return renderCake(ctx, { ...iconCake(it), sprites }, { cx: size / 2, floor: size * 0.95, maxW: size * 0.98, maxH: size * 0.9 });
  // начинка, цветок без фото — цветной кружок
  const g = ctx.createRadialGradient(size * 0.38, size * 0.36, 1, size / 2, size / 2, size * 0.34);
  g.addColorStop(0, shade(it.color, 0.45)); g.addColorStop(1, shade(it.color, -0.06));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.31, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(60,30,27,0.16)"; ctx.lineWidth = 1; ctx.stroke();
}

const imgCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImage(url: string): Promise<HTMLImageElement | null> {
  let p = imgCache.get(url);
  if (!p) {
    p = new Promise((res) => {
      const im = new Image();
      im.decoding = "async";
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = url;
    });
    imgCache.set(url, p);
  }
  return p;
}

/** Рендер состава вне экрана — для превью в корзине и заказе. */
export async function snapshotComposition(c: Composition, items: CatalogItem[], cut = true): Promise<string> {
  const urls = new Set<string>();
  sceneInput(c, items, (u) => { urls.add(u); return null; }, cut);
  const imgs = new Map(await Promise.all([...urls].map(async (u) => [u, await loadImage(u)] as const)));
  const big = document.createElement("canvas");
  big.width = CANVAS_W; big.height = CANVAS_H;
  renderScene(big.getContext("2d")!, sceneInput(c, items, (u) => imgs.get(u) ?? null, cut));
  return toPreview(big);
}

function toPreview(src: HTMLCanvasElement, width = 360) {
  const out = document.createElement("canvas");
  out.width = width; out.height = Math.round((width * CANVAS_H) / CANVAS_W);
  const x = out.getContext("2d")!;
  x.fillStyle = "#ffffff";
  x.fillRect(0, 0, out.width, out.height);
  x.drawImage(src, 0, 0, out.width, out.height);
  return out.toDataURL("image/webp", 0.82);
}
