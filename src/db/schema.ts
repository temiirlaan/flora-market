import { sql } from "drizzle-orm";
import {
  pgTable, pgEnum, uuid, text, integer, boolean, timestamp, jsonb, serial, uniqueIndex, index, date,
} from "drizzle-orm/pg-core";
import type { Composition, ItemOptions } from "@/lib/types";
export type { Composition };

export const roleEnum = pgEnum("role", ["admin", "shop", "customer"]);
export const categoryEnum = pgEnum("category", ["flowers", "cakes", "bakery", "other"]);
export const shopStatusEnum = pgEnum("shop_status", ["pending", "active", "hidden"]);
export const itemKindEnum = pgEnum("item_kind", [
  "flower", "wrapper", "ribbon",
  // торт: ярус, начинка, покрытие, украшение, упаковка
  "cake_tier", "cake_filling", "cake_coating", "cake_decor", "cake_box",
  // аксессуары
  "toy", "balloon",
]);
export const photoStatusEnum = pgEnum("photo_status", ["processing", "ready", "failed"]);
export const moderationEnum = pgEnum("moderation", ["pending", "approved", "rejected"]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "card", "apple_pay", "google_pay"]);
export const orderStatusEnum = pgEnum("order_status", [
  "new", "accepted", "in_progress", "delivering", "completed", "rejected", "cancelled",
]);

/** Тарифы магазинов: цены и лимиты — в src/lib/plans.ts. */
export const planEnum = pgEnum("plan", ["standard", "pro", "max"]);
export const planPaymentStatusEnum = pgEnum("plan_payment_status", ["pending", "confirmed", "rejected"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  role: roleEnum("role").notNull().default("customer"),
  isBlocked: boolean("is_blocked").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("users_email_idx").on(t.email)]);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256 токена
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

export const shops = pgTable("shops", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  category: categoryEnum("category").notNull().default("flowers"),
  description: text("description").notNull().default(""),
  address: text("address").notNull().default(""),
  phone: text("phone").notNull().default(""),
  accent: text("accent").notNull().default("#A8325E"),
  logoPhotoId: uuid("logo_photo_id"),
  doubleLayerPrice: integer("double_layer_price").notNull().default(400),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
  status: shopStatusEnum("status").notNull().default("pending"),
  // Тариф и дата, до которой он оплачен. null — срок ещё не начался (заявка) или не ограничен.
  plan: planEnum("plan").notNull().default("pro"),
  paidUntil: timestamp("paid_until", { withTimezone: true }),
  // Реквизиты для выплат магазину. Заполняет магазин в кабинете, видит админ.
  payoutKaspiPhone: text("payout_kaspi_phone").notNull().default(""),
  payoutIban: text("payout_iban").notNull().default(""),
  payoutBank: text("payout_bank").notNull().default(""),
  payoutTaxId: text("payout_tax_id").notNull().default(""), // ИИН или БИН
  payoutRecipient: text("payout_recipient").notNull().default(""),
  // Куда слать уведомления о новых заказах. Telegram подключается через бота, WhatsApp — на будущее.
  notifyTelegramChatId: text("notify_telegram_chat_id").notNull().default(""),
  notifyWhatsappPhone: text("notify_whatsapp_phone").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("shops_slug_idx").on(t.slug), index("shops_owner_idx").on(t.ownerId)]);

/** Журнал оплат тарифа: магазин сообщает о переводе, админ подтверждает или отклоняет. */
export const planPayments = pgTable("plan_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
  plan: planEnum("plan").notNull(),
  amount: integer("amount").notNull(), // цена на момент заявки, ₸
  status: planPaymentStatusEnum("status").notNull().default("pending"),
  paidUntil: timestamp("paid_until", { withTimezone: true }), // срок тарифа после подтверждения
  decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("plan_payments_shop_idx").on(t.shopId),
  // у магазина может быть только одна заявка, ждущая проверки
  uniqueIndex("plan_payments_pending_idx").on(t.shopId).where(sql`${t.status} = 'pending'`),
]);

export const photos = pgTable("photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  shopId: uuid("shop_id").references(() => shops.id, { onDelete: "cascade" }),
  purpose: text("purpose").notNull(), // item | bouquet | logo
  cutout: boolean("cutout").notNull().default(false),
  originalPath: text("original_path").notNull(),
  processedPath: text("processed_path"),
  width: integer("width"),
  height: integer("height"),
  status: photoStatusEnum("status").notNull().default("processing"),
  moderation: moderationEnum("moderation").notNull().default("pending"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("photos_shop_idx").on(t.shopId), index("photos_moderation_idx").on(t.moderation)]);

export const items = pgTable("items", {
  id: uuid("id").primaryKey().defaultRandom(),
  shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
  kind: itemKindEnum("kind").notNull(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  color: text("color").notNull().default("#cccccc"),
  photoId: uuid("photo_id").references(() => photos.id, { onDelete: "set null" }),
  // Форма, размер, материал, надпись — смысл зависит от kind, см. ItemOptions
  options: jsonb("options").$type<ItemOptions>().notNull().default({}),
  isStandard: boolean("is_standard").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
}, (t) => [index("items_shop_idx").on(t.shopId)]);


export const bouquets = pgTable("bouquets", {
  id: uuid("id").primaryKey().defaultRandom(),
  shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(),
  photoId: uuid("photo_id").references(() => photos.id, { onDelete: "set null" }),
  composition: jsonb("composition").$type<Composition>().notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
}, (t) => [index("bouquets_shop_idx").on(t.shopId)]);

/** Открытки, которые магазин по желанию предлагает к заказу. */
export const postcards = pgTable("postcards", {
  id: uuid("id").primaryKey().defaultRandom(),
  shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  price: integer("price").notNull().default(0),
  photoId: uuid("photo_id"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("postcards_shop_idx").on(t.shopId)]);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  number: serial("number").notNull(),
  customerId: uuid("customer_id").notNull().references(() => users.id),
  shopId: uuid("shop_id").notNull().references(() => shops.id),
  status: orderStatusEnum("status").notNull().default("new"),
  total: integer("total").notNull(),
  recipientName: text("recipient_name").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  deliveryDate: date("delivery_date").notNull(),
  deliveryTime: text("delivery_time").notNull(),
  comment: text("comment").notNull().default(""),
  shopNote: text("shop_note").notNull().default(""),
  paymentMethod: paymentMethodEnum("payment_method").notNull().default("cash"),
  // Открытка: название и цена копируются в заказ, чтобы не меняться вместе с каталогом
  postcardId: uuid("postcard_id").references(() => postcards.id, { onDelete: "set null" }),
  postcardName: text("postcard_name").notNull().default(""),
  postcardPrice: integer("postcard_price").notNull().default(0),
  postcardText: text("postcard_text").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("orders_shop_idx").on(t.shopId), index("orders_customer_idx").on(t.customerId)]);

export type OrderLineConfig = Composition & { bouquetId: string | null };

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  config: jsonb("config").$type<OrderLineConfig>().notNull(),
  lines: jsonb("lines").$type<string[]>().notNull(),
  price: integer("price").notNull(),
  qty: integer("qty").notNull().default(1),
  previewPath: text("preview_path"),
});

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  shopId: uuid("shop_id").notNull().references(() => shops.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  customerId: uuid("customer_id").references(() => users.id, { onDelete: "set null" }),
  rating: integer("rating").notNull(),
  text: text("text").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("reviews_shop_idx").on(t.shopId), uniqueIndex("reviews_order_idx").on(t.orderId)]);

/* ---------- Поддержка: обращения покупателей, по желанию привязанные к заказу ---------- */

export const ticketTopicEnum = pgEnum("ticket_topic", ["order", "delivery", "payment", "other"]);
export const ticketStatusEnum = pgEnum("ticket_status", ["open", "answered", "closed"]);

export const supportTickets = pgTable("support_tickets", {
  id: uuid("id").primaryKey().defaultRandom(),
  number: serial("number").notNull(),
  customerId: uuid("customer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  topic: ticketTopicEnum("topic").notNull().default("other"),
  status: ticketStatusEnum("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("support_tickets_customer_idx").on(t.customerId), index("support_tickets_status_idx").on(t.status)]);

export const supportMessages = pgTable("support_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  ticketId: uuid("ticket_id").notNull().references(() => supportTickets.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  fromStaff: boolean("from_staff").notNull().default(false),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("support_messages_ticket_idx").on(t.ticketId)]);

export type User = typeof users.$inferSelect;
export type Shop = typeof shops.$inferSelect;
export type Item = typeof items.$inferSelect;
export type Photo = typeof photos.$inferSelect;
export type Bouquet = typeof bouquets.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Postcard = typeof postcards.$inferSelect;
export type PlanPayment = typeof planPayments.$inferSelect;
export type Role = User["role"];
