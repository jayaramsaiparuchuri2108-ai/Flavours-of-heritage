CREATE TYPE "public"."review_source" AS ENUM('website', 'google');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "source" "review_source" DEFAULT 'website' NOT NULL;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "status" "review_status" DEFAULT 'approved' NOT NULL;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "external_id" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "author_photo_url" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "author_url" text;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "reviews_status_featured_idx" ON "reviews" USING btree ("status","is_featured");--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_external_id_unique" UNIQUE("external_id");--> statement-breakpoint
-- Backfill status from the existing approval flag so nothing hidden becomes visible:
-- approved stay approved; unapproved sample reviews (no customer account) become rejected;
-- unapproved customer reviews wait for moderation.
UPDATE "reviews" SET "status" = CASE
  WHEN "is_approved" THEN 'approved'::"review_status"
  WHEN "user_id" IS NULL THEN 'rejected'::"review_status"
  ELSE 'pending'::"review_status"
END;
