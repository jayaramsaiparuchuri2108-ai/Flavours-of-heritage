-- Additive and idempotent: safe to re-run if a previous attempt stopped part-way.
DO $$ BEGIN
  CREATE TYPE "public"."review_source" AS ENUM('website', 'google');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
DO $$ BEGIN
  CREATE TYPE "public"."review_status" AS ENUM('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "source" "review_source" DEFAULT 'website' NOT NULL;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "status" "review_status" DEFAULT 'approved' NOT NULL;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "external_id" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "author_photo_url" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "author_url" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "published_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "reviews_status_featured_idx" ON "reviews" USING btree ("status","is_featured");--> statement-breakpoint
DO $$ BEGIN
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_external_id_unique" UNIQUE("external_id");
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL; END $$;--> statement-breakpoint
-- Backfill status from the existing approval flag so nothing hidden becomes visible:
-- approved stay approved; unapproved sample reviews (no customer account) become rejected;
-- unapproved customer reviews wait for moderation. Only touches Google-free rows.
UPDATE "reviews" SET "status" = CASE
  WHEN "is_approved" THEN 'approved'::"review_status"
  WHEN "user_id" IS NULL THEN 'rejected'::"review_status"
  ELSE 'pending'::"review_status"
END
WHERE "source" = 'website';
