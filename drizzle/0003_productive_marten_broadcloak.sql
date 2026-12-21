CREATE TABLE "postcards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid NOT NULL,
	"name" text NOT NULL,
	"price" integer DEFAULT 0 NOT NULL,
	"photo_id" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "postcard_id" uuid;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "postcard_name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "postcard_price" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "postcard_text" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "postcards" ADD CONSTRAINT "postcards_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "postcards_shop_idx" ON "postcards" USING btree ("shop_id");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_postcard_id_postcards_id_fk" FOREIGN KEY ("postcard_id") REFERENCES "public"."postcards"("id") ON DELETE set null ON UPDATE no action;