/* Начальные данные: админ, демо-магазины и кондитерские, товары, готовые букеты и торты, отзывы.
   Запуск: npm run db:seed. Повторный запуск ничего не дублирует. */
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { compositionPrice } from "../src/lib/pricing";
import type { Composition, ItemKind, ItemOptions } from "../src/lib/types";

const { users, shops, items, bouquets, postcards, reviews } = schema;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

async function user(email: string, password: string, name: string, role: "admin" | "shop" | "customer", phone?: string) {
  const found = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (found) return found;
  const [u] = await db.insert(users).values({ email, name, role, phone, passwordHash: await bcrypt.hash(password, 11) }).returning();
  console.log(`  + ${role}: ${email}`);
  return u;
}

const FLOWERS = [
  ["Роза красная", 900, "#b3123b"],
  ["Роза кремовая", 950, "#efd9bf"],
  ["Пион розовый", 1800, "#e88aa8"],
  ["Тюльпан розовый", 550, "#e0577f"],
  ["Хризантема кустовая", 700, "#f3efe4"],
  ["Гербера", 650, "#e03a6e"],
] as const;
const WRAPPERS = [
  ["Крафт", 500, "#c49a6c", false],
  ["Матовая пудровая", 700, "#e6c4cb", false],
  ["Белая матовая", 650, "#f3f0ea", false],
  ["Графит", 700, "#3d3b42", false],
  ["Прозрачная плёнка", 400, "#dbeaf3", true],
] as const;
const RIBBONS = [
  ["Атлас бордо", 300, "#7d1d3f"],
  ["Атлас белый", 300, "#f7f7f5"],
  ["Золото", 350, "#c9a24a"],
  ["Шалфей", 300, "#6a8a6f"],
] as const;

const SHOPS = [
  { slug: "orange", name: "Оранж", accent: "#e07a1f", address: "Алматы, пр. Абая, 52", description: "Сезонные цветы и монобукеты. Доставка по Алматы за 2 часа.", owner: ["orange@flora.kz", "Айгерим"], priceK: 1 },
  { slug: "bloom-almaty", name: "Bloom Almaty", accent: "#9e2a55", address: "Алматы, ул. Жибек Жолы, 115", description: "Авторские букеты в европейском стиле, пионы круглый год.", owner: ["bloom@flora.kz", "Дана"], priceK: 1.15 },
  { slug: "tulpan", name: "Тюльпан", accent: "#4f6b57", address: "Алматы, мкр. Самал-2, 58", description: "Тюльпаны, хризантемы и недорогие букеты на каждый день.", owner: ["tulpan@flora.kz", "Ержан"], priceK: 0.9 },
];

type Good = [kind: ItemKind, name: string, price: number, color: string, options?: ItemOptions];

const GIFTS: Good[] = [
  ["toy", "Мишка с бантом", 6500, "#b0692f"],
  ["toy", "Мишка-лётчик", 6900, "#9a6a2c"],
  ["toy", "Осьминожек", 5500, "#4d7389"],
  ["toy", "Обезьянка", 4900, "#5b4a45"],
  ["balloon", "Шар матовый пудровый", 450, "#f2b8c6", { shape: "round", finish: "matte" }],
  ["balloon", "Шар глянцевый малиновый", 500, "#c42e5a", { shape: "round", finish: "glossy" }],
  ["balloon", "Шар хром, золото", 800, "#d1a545", { shape: "round", finish: "chrome" }],
  ["balloon", "Шар прозрачный с конфетти", 750, "#e86a92", { shape: "round", finish: "confetti" }],
  ["balloon", "Шар «С днём рождения»", 900, "#7fb7c9", { shape: "round", finish: "glossy", text: "С днём рождения!" }],
  ["balloon", "Сердце «Люблю»", 1200, "#d42a4b", { shape: "heart", finish: "glossy", text: "Люблю" }],
  ["balloon", "Звезда хром, серебро", 1100, "#aeb6c2", { shape: "star", finish: "chrome" }],
];
const POSTCARDS: [string, number][] = [["Полевые цветы", 500], ["С сердцем", 600], ["Чистая с крафтовым конвертом", 0]];

const CAKE_GOODS: Good[] = [
  ["cake_tier", "Ванильный бисквит, 24 см", 14000, "#f3d9a4", { shape: "round", size: 24 }],
  ["cake_tier", "Ванильный бисквит, 18 см", 9000, "#f3d9a4", { shape: "round", size: 18 }],
  ["cake_tier", "Ванильный бисквит, 12 см", 5500, "#f3d9a4", { shape: "round", size: 12 }],
  ["cake_tier", "Шоколадный бисквит, 24 см", 15000, "#5a3322", { shape: "round", size: 24 }],
  ["cake_tier", "Шоколадный бисквит, 18 см", 9800, "#5a3322", { shape: "round", size: 18 }],
  ["cake_tier", "Шоколадный бисквит, 12 см", 6000, "#5a3322", { shape: "round", size: 12 }],
  ["cake_tier", "Красный бархат, 18 см", 10500, "#a5283a", { shape: "round", size: 18 }],
  ["cake_tier", "Квадратный ванильный, 22 см", 15500, "#f3d9a4", { shape: "square", size: 22 }],
  ["cake_filling", "Сливочный крем-чиз", 1200, "#fff6e6"],
  ["cake_filling", "Клубника со сливками", 1800, "#e8607a"],
  ["cake_filling", "Шоколадный ганаш", 1700, "#4a2718"],
  ["cake_filling", "Солёная карамель", 1600, "#c9822f"],
  ["cake_filling", "Фисташка и малина", 2400, "#9db86a"],
  ["cake_coating", "Белый крем, гладкий", 1000, "#fff7ef", { finish: "smooth" }],
  ["cake_coating", "Розовый крем, гладкий", 1200, "#f4b9c8", { finish: "smooth" }],
  ["cake_coating", "Фисташковый крем мазками", 1300, "#cfe0b4", { finish: "texture" }],
  ["cake_coating", "Полуголый торт", 600, "#fff4e4", { finish: "naked" }],
  ["cake_coating", "Зеркальная глазурь, шоколад", 1900, "#4b2517", { finish: "glaze" }],
  ["cake_coating", "Зеркальная глазурь, малина", 1900, "#b81e45", { finish: "glaze" }],
  ["cake_decor", "Свежие ягоды", 2500, "#d5202f", { shape: "berries" }],
  ["cake_decor", "Макаронс", 2200, "#e79ab4", { shape: "macarons" }],
  ["cake_decor", "Кремовые розы", 1900, "#f0a3b5", { shape: "roses" }],
  ["cake_decor", "Безе", 1200, "#fff3ea", { shape: "meringue" }],
  ["cake_decor", "Шоколадные осколки", 1300, "#4a2718", { shape: "chocolate" }],
  ["cake_decor", "Шоколадные подтёки", 1100, "#4a2718", { shape: "drip" }],
  ["cake_decor", "Жемчужная кайма", 900, "#fbf3ea", { shape: "pearls" }],
  ["cake_decor", "Свечи", 500, "#e86a92", { shape: "candles" }],
  ["cake_box", "Белая с окном", 900, "#f7f1ea", { shape: "window" }],
  ["cake_box", "Крафтовая с окном", 800, "#c49a6c", { shape: "window" }],
  ["cake_box", "Прозрачная, розовая крышка", 1600, "#e79ab4", { shape: "clear" }],
  ["cake_box", "Круглая шоколадная", 1500, "#6b3f2c", { shape: "round" }],
  ["cake_box", "Золотая подложка", 400, "#d1a545", { shape: "open" }],
];

type CakePlan = { name: string; description: string; tiers: [string, string, string][]; decor: string[]; box: string | null; inscription: string };
const CAKES: CakePlan[] = [
  { name: "Ягодное облако", description: "Два яруса, клубника со сливками и свежие ягоды", tiers: [["Ванильный бисквит, 24 см", "Клубника со сливками", "Белый крем, гладкий"], ["Ванильный бисквит, 18 см", "Сливочный крем-чиз", "Белый крем, гладкий"]], decor: ["Свежие ягоды"], box: null, inscription: "" },
  { name: "Тройной шоколад", description: "Шоколадный бисквит с ганашем и подтёками", tiers: [["Шоколадный бисквит, 18 см", "Шоколадный ганаш", "Розовый крем, гладкий"]], decor: ["Шоколадные подтёки", "Макаронс", "Шоколадные осколки"], box: null, inscription: "" },
  { name: "С днём рождения", description: "Торт с надписью и свечами в коробке с окном", tiers: [["Красный бархат, 18 см", "Сливочный крем-чиз", "Белый крем, гладкий"]], decor: ["Свечи", "Жемчужная кайма", "Безе"], box: "Белая с окном", inscription: "С днём рождения!" },
  { name: "Праздничный", description: "Три яруса с кремовыми розами", tiers: [["Ванильный бисквит, 24 см", "Фисташка и малина", "Розовый крем, гладкий"], ["Ванильный бисквит, 18 см", "Фисташка и малина", "Белый крем, гладкий"], ["Ванильный бисквит, 12 см", "Сливочный крем-чиз", "Розовый крем, гладкий"]], decor: ["Кремовые розы", "Жемчужная кайма"], box: null, inscription: "" },
];

const CAKE_SHOPS = [
  { slug: "sladkiy-dom", name: "Сладкий дом", accent: "#c42e5a", address: "Алматы, ул. Кабанбай батыра, 87", description: "Торты на заказ за сутки: ярусы, начинки и оформление на ваш вкус.", owner: ["sladkiy@flora.kz", "Гульнара"], priceK: 1 },
  { slug: "vanil", name: "Ваниль", accent: "#8a5a2b", address: "Алматы, пр. Достык, 132", description: "Бисквитные и шоколадные торты, бережная доставка в коробке.", owner: ["vanil@flora.kz", "Алина"], priceK: 1.1 },
] as const;

const CAKE_REVIEWS: [number, string, string][] = [
  [5, "Жанна", "Торт приехал таким же, как в конструкторе. Начинка с клубникой чудесная."],
  [5, "Руслан", "Заказывал два яруса на юбилей, хватило всем гостям."],
  [4, "Диана", "Очень вкусно, только коробку хотелось бы покрепче."],
];

const REVIEW_TEXTS: [number, string, string][] = [
  [5, "Асель", "Собрала букет сама в конструкторе, привезли ровно таким, как на картинке."],
  [5, "Мадина", "Цветы свежие, простояли больше недели."],
  [4, "Тимур", "Всё понравилось, курьер приехал на 20 минут позже окна."],
  [5, "Алия", "Красивая упаковка и аккуратная лента. Буду заказывать ещё."],
  [4, "Нурлан", "Хороший букет, но хотелось бы больше вариантов обёрток."],
];

const round50 = (n: number, k: number) => Math.round((n * k) / 50) * 50;

async function addGoods(shopId: string, goods: Good[], k: number) {
  return db.insert(items).values(goods.map(([kind, name, price, color, options], i) => ({ shopId, kind, name, price: round50(price, k), color, options: options ?? {}, sort: i }))).returning();
}

/** Аксессуары и открытки. Демо-магазины, созданные раньше, получают их при повторном запуске. */
async function addGifts(shopId: string, k: number) {
  const kinds = new Set((await db.select({ kind: items.kind }).from(items).where(eq(items.shopId, shopId))).map((i) => i.kind));
  if (!kinds.has("toy") && !kinds.has("balloon")) await addGoods(shopId, GIFTS, k);
  if (!(await db.query.postcards.findFirst({ where: eq(postcards.shopId, shopId) }))) {
    await db.insert(postcards).values(POSTCARDS.map(([name, price]) => ({ shopId, name, price })));
  }
}

async function cakeShops() {
  for (const [si, s] of CAKE_SHOPS.entries()) {
    const owner = await user(s.owner[0], "Shop12345", s.owner[1], "shop", "+7 702 000 00 1" + (si + 1));
    if (await db.query.shops.findFirst({ where: eq(shops.slug, s.slug) })) continue;
    const [shop] = await db.insert(shops).values({
      slug: s.slug, name: s.name, accent: s.accent, address: s.address, description: s.description,
      phone: owner.phone ?? "", ownerId: owner.id, status: "active", category: "cakes",
    }).returning();
    console.log(`  + кондитерская ${s.name}`);
    await addGifts(shop.id, s.priceK);
    const goods = await addGoods(shop.id, CAKE_GOODS, s.priceK);
    const id = (name: string) => goods.find((g) => g.name === name)!.id;
    await db.insert(bouquets).values(CAKES.map((c, i) => {
      const composition: Composition = {
        flowers: {}, wrapperId: null, ribbonId: null, doubleLayer: false,
        cake: { tiers: c.tiers.map(([t, f, o]) => ({ tierId: id(t), fillingId: id(f), coatingId: id(o) })), decorIds: c.decor.map(id), boxId: c.box ? id(c.box) : null, inscription: c.inscription },
      };
      const price = Math.round((compositionPrice(composition, goods, 0) * 0.95) / 100) * 100; // у готовых тортов небольшая скидка
      return { shopId: shop.id, name: c.name, description: c.description, price, composition, sort: i };
    }));
    await db.insert(reviews).values(CAKE_REVIEWS.slice(0, 3 - si).map(([rating, authorName, text]) => ({ shopId: shop.id, rating, authorName, text })));
  }
}

async function main() {
  console.log("Сид…");
  await user(process.env.ADMIN_EMAIL ?? "admin@flora.kz", process.env.ADMIN_PASSWORD ?? "Admin12345", "Администратор", "admin");
  await user("client@flora.kz", "Client12345", "Камила", "customer", "+7 701 000 00 01");

  for (const [si, s] of SHOPS.entries()) {
    const owner = await user(s.owner[0], "Shop12345", s.owner[1], "shop", "+7 702 000 00 0" + (si + 1));
    let shop = await db.query.shops.findFirst({ where: eq(shops.slug, s.slug) });
    if (shop) { await addGifts(shop.id, s.priceK); continue; }
    [shop] = await db.insert(shops).values({
      slug: s.slug, name: s.name, accent: s.accent, address: s.address, description: s.description,
      phone: owner.phone ?? "", ownerId: owner.id, status: "active", category: "flowers",
    }).returning();
    console.log(`  + магазин ${s.name}`);
    const p = (n: number) => Math.round((n * s.priceK) / 50) * 50;
    const fl = await db.insert(items).values(FLOWERS.map(([name, price, color], i) => ({ shopId: shop!.id, kind: "flower" as const, name, price: p(price), color, sort: i }))).returning();
    const wr = await db.insert(items).values(WRAPPERS.map(([name, price, color, std], i) => ({ shopId: shop!.id, kind: "wrapper" as const, name, price: p(price), color, isStandard: std, sort: i }))).returning();
    const rb = await db.insert(items).values(RIBBONS.map(([name, price, color], i) => ({ shopId: shop!.id, kind: "ribbon" as const, name, price: p(price), color, sort: i }))).returning();
    const by = (list: typeof fl, name: string) => list.find((x) => x.name === name)!.id;
    const ready = [
      { name: "Нежность", description: "Пионы и кустовая хризантема в пудровой бумаге", flowers: { [by(fl, "Пион розовый")]: 5, [by(fl, "Хризантема кустовая")]: 4 }, w: "Матовая пудровая", r: "Атлас белый", d: true },
      { name: "Классика", description: "15 красных роз в графитовой обёртке", flowers: { [by(fl, "Роза красная")]: 15 }, w: "Графит", r: "Атлас бордо", d: false },
      { name: "Весна", description: "Тюльпаны и герберы в крафте", flowers: { [by(fl, "Тюльпан розовый")]: 11, [by(fl, "Гербера")]: 4 }, w: "Крафт", r: "Шалфей", d: false },
      { name: "Утро", description: "Кремовые розы в белой бумаге", flowers: { [by(fl, "Роза кремовая")]: 9 }, w: "Белая матовая", r: "Золото", d: false },
    ];
    for (const [i, b] of ready.entries()) {
      const composition = { flowers: b.flowers, wrapperId: by(wr, b.w), ribbonId: by(rb, b.r), doubleLayer: b.d };
      const all = [...fl, ...wr, ...rb];
      let price = Object.entries(b.flowers).reduce((a, [id, n]) => a + all.find((x) => x.id === id)!.price * n, 0)
        + all.find((x) => x.id === composition.wrapperId)!.price + all.find((x) => x.id === composition.ribbonId)!.price + (b.d ? 400 : 0);
      price = Math.round((price * 0.95) / 100) * 100; // у готовых букетов небольшая скидка
      await db.insert(bouquets).values({ shopId: shop.id, name: b.name, description: b.description, price, composition, sort: i });
    }
    await addGifts(shop.id, s.priceK);
    const n = 3 + si;
    await db.insert(reviews).values(REVIEW_TEXTS.slice(0, n).map(([rating, authorName, text]) => ({ shopId: shop!.id, rating: si === 2 && rating === 4 ? 5 : rating, authorName, text })));
  }
  await cakeShops();
  console.log("Готово.");
}

main().then(() => pool.end()).catch((e) => { console.error(e); pool.end(); process.exit(1); });
