CREATE TYPE "public"."plan" AS ENUM('standard', 'pro', 'max');--> statement-breakpoint
CREATE TYPE "public"."plan_payment_status" AS ENUM('pending', 'confirmed', 'rejected');--> statement-breakpoint
CREATE TABLE "plan_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid NOT NULL,
	"plan" "plan" NOT NULL,
	"amount" integer NOT NULL,
	"status" "plan_payment_status" DEFAULT 'pending' NOT NULL,
	"paid_until" timestamp with time zone,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "plan" "plan" DEFAULT 'pro' NOT NULL;--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "paid_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "plan_payments" ADD CONSTRAINT "plan_payments_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan_payments" ADD CONSTRAINT "plan_payments_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plan_payments_shop_idx" ON "plan_payments" USING btree ("shop_id");--> statement-breakpoint
CREATE UNIQUE INDEX "plan_payments_pending_idx" ON "plan_payments" USING btree ("shop_id") WHERE "plan_payments"."status" = 'pending';--> statement-breakpoint
-- Уже подключённые магазины получают бесплатный первый месяц.
UPDATE "shops" SET "paid_until" = now() + interval '30 days' WHERE "status" <> 'pending';
