ALTER TABLE "shops" ADD COLUMN "notify_telegram_chat_id" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "notify_whatsapp_phone" text DEFAULT '' NOT NULL;