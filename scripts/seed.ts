/* Начальные данные: админ, демо-магазины, товары, готовые букеты, отзывы.
   Запуск: npm run db:seed. Повторный запуск ничего не дублирует. */
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";

const { users, shops, items, bouquets, reviews } = schema;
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

const REVIEW_TEXTS: [number, string, string][] = [
  [5, "Асель", "Собрала букет сама в конструкторе, привезли ровно таким, как на картинке."],
  [5, "Мадина", "Цветы свежие, простояли больше недели."],
  [4, "Тимур", "Всё понравилось, курьер приехал на 20 минут позже окна."],
  [5, "Алия", "Красивая упаковка и аккуратная лента. Буду заказывать ещё."],
  [4, "Нурлан", "Хороший букет, но хотелось бы больше вариантов обёрток."],
];

async function main() {
  console.log("Сид…");
  await user(process.env.ADMIN_EMAIL ?? "admin@flora.kz", process.env.ADMIN_PASSWORD ?? "Admin12345", "Администратор", "admin");
  await user("client@flora.kz", "Client12345", "Камила", "customer", "+7 701 000 00 01");

  for (const [si, s] of SHOPS.entries()) {
    const owner = await user(s.owner[0], "Shop12345", s.owner[1], "shop", "+7 702 000 00 0" + (si + 1));
    let shop = await db.query.shops.findFirst({ where: eq(shops.slug, s.slug) });
    if (shop) continue;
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
    const n = 3 + si;
    await db.insert(reviews).values(REVIEW_TEXTS.slice(0, n).map(([rating, authorName, text]) => ({ shopId: shop!.id, rating: si === 2 && rating === 4 ? 5 : rating, authorName, text })));
  }
  console.log("Готово.");
}

main().then(() => pool.end()).catch((e) => { console.error(e); pool.end(); process.exit(1); });
