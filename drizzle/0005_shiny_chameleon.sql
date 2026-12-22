ALTER TYPE "public"."item_kind" ADD VALUE 'cake_tier';--> statement-breakpoint
ALTER TYPE "public"."item_kind" ADD VALUE 'cake_filling';--> statement-breakpoint
ALTER TYPE "public"."item_kind" ADD VALUE 'cake_coating';--> statement-breakpoint
ALTER TYPE "public"."item_kind" ADD VALUE 'cake_decor';--> statement-breakpoint
ALTER TYPE "public"."item_kind" ADD VALUE 'cake_box';--> statement-breakpoint
ALTER TYPE "public"."item_kind" ADD VALUE 'toy';--> statement-breakpoint
ALTER TYPE "public"."item_kind" ADD VALUE 'balloon';--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "options" jsonb DEFAULT '{}'::jsonb NOT NULL;