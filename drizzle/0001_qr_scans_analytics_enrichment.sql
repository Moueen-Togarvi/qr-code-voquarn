CREATE TYPE "public"."device_type" AS ENUM('mobile', 'tablet', 'desktop', 'other');--> statement-breakpoint
ALTER TABLE "qr_scans" ADD COLUMN "device_type" "device_type";--> statement-breakpoint
ALTER TABLE "qr_scans" ADD COLUMN "os" varchar(40);--> statement-breakpoint
ALTER TABLE "qr_scans" ADD COLUMN "browser" varchar(40);--> statement-breakpoint
ALTER TABLE "qr_scans" ADD COLUMN "referrer" text;--> statement-breakpoint
CREATE INDEX "qr_scans_country_idx" ON "qr_scans" USING btree ("country");--> statement-breakpoint
CREATE INDEX "qr_scans_device_type_idx" ON "qr_scans" USING btree ("device_type");