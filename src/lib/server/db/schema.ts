import {
	boolean,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	varchar
} from 'drizzle-orm/pg-core';
// Relative + extension-ful, not the usual `$lib` alias: these are runtime
// value imports (needed to build the pgEnums), and plain-Node maintenance
// scripts (scripts/*.mjs) that import schema.ts directly can't resolve
// SvelteKit's path alias or extension-less resolution.
import { DEVICE_TYPES } from '../../analytics/ua.ts';
import { BLOCK_TYPES } from '../../landing/block.ts';
import type { DesignConfig } from '$lib/qr/design';
import type { StaticContent } from '$lib/qr/payload';
import type { BlockContent } from '$lib/landing/block';
import type { LandingTheme } from '$lib/landing/theme';

export const qrTypeEnum = pgEnum('qr_type', ['static', 'dynamic']);
export const deviceTypeEnum = pgEnum('device_type', DEVICE_TYPES);
export const blockTypeEnum = pgEnum('block_type', BLOCK_TYPES);

/**
 * Core table. Two structural commitments from the build plan live here:
 *
 * G1 (permanent codes) — `is_active` defaults to true and is only ever flipped
 * by an explicit user action. Nothing in this codebase sets it to false on a
 * schedule, a quota, or a billing event. Deletion is soft (`deleted_at`) so a
 * slug is never recycled and a printed code can never resolve to someone
 * else's destination.
 *
 * G2 (SMB pricing) — no per-code counters, quotas or plan columns. Metering a
 * code would make the row depend on a billing model we deliberately have not
 * chosen yet.
 */
export const qrCodes = pgTable(
	'qr_codes',
	{
		id: uuid('id').primaryKey().defaultRandom(),

		/** Reserved for the Auth Phase; null for every Phase 1 row. */
		userId: uuid('user_id'),

		/**
		 * Phase 1 has no accounts, but an open dashboard would let anyone edit
		 * anyone's dynamic destination. This opaque per-browser token scopes
		 * ownership until real auth lands, at which point the Auth Phase claims
		 * rows by token and backfills `user_id`.
		 */
		ownerToken: varchar('owner_token', { length: 64 }).notNull(),

		type: qrTypeEnum('type').notNull(),
		title: varchar('title', { length: 120 }).notNull(),

		/** Dynamic only. Never reused, even after soft delete. */
		shortSlug: varchar('short_slug', { length: 32 }),

		/** Dynamic only — the editable target. This is the product's core value. */
		destinationUrl: text('destination_url'),

		/** Static only — structured payload (url | text | wifi | vcard). */
		staticContent: jsonb('static_content').$type<StaticContent>(),

		designConfig: jsonb('design_config').$type<DesignConfig>().notNull(),

		/** G1: user-controlled only. */
		isActive: boolean('is_active').notNull().default(true),

		deletedAt: timestamp('deleted_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [
		// Redirect hot path: one indexed lookup per scan.
		uniqueIndex('qr_codes_short_slug_idx').on(t.shortSlug),
		index('qr_codes_owner_token_idx').on(t.ownerToken),
		index('qr_codes_user_id_idx').on(t.userId)
	]
);

/**
 * G3 (privacy-first): raw IPs are never written. `ipHash` is a rotating HMAC
 * pseudonym (see $lib/server/privacy) — it rotates daily, so it is only
 * meaningful for "unique-ish visitors *within* a day", never as a stable
 * identifier across a date range. `deviceType`/`os`/`browser` come from
 * parsing the user agent string already being stored — no new PII. `country`
 * comes from a GeoIP lookup against the raw IP at scan time, immediately
 * discarded — see $lib/server/geo.
 */
export const qrScans = pgTable(
	'qr_scans',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		qrCodeId: uuid('qr_code_id')
			.notNull()
			.references(() => qrCodes.id, { onDelete: 'cascade' }),
		scannedAt: timestamp('scanned_at', { withTimezone: true }).notNull().defaultNow(),
		/** HMAC-SHA256(ip, secret + day) — not the IP, and not reversible. */
		ipHash: varchar('ip_hash', { length: 64 }),
		userAgent: text('user_agent'),
		country: varchar('country', { length: 2 }),
		deviceType: deviceTypeEnum('device_type'),
		os: varchar('os', { length: 40 }),
		browser: varchar('browser', { length: 40 }),
		referrer: text('referrer')
	},
	(t) => [
		index('qr_scans_code_time_idx').on(t.qrCodeId, t.scannedAt),
		index('qr_scans_country_idx').on(t.country),
		index('qr_scans_device_type_idx').on(t.deviceType)
	]
);

/**
 * A landing page is not owned by a QR code — `qrCodeId` is nullable and purely
 * informational ("created from this code"). The actual link between a dynamic
 * code and a page is that the code's `destination_url` happens to be the
 * page's public `/p/[slug]` URL — an ordinary URL, exactly like any other
 * destination. This means the Phase 1 redirect handler and Phase 2 scan
 * logging need zero changes to support landing pages: a "smart redirect" is
 * just a redirect to a URL that happens to be one of ours.
 */
export const landingPages = pgTable(
	'landing_pages',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		ownerToken: varchar('owner_token', { length: 64 }).notNull(),
		qrCodeId: uuid('qr_code_id').references(() => qrCodes.id, { onDelete: 'set null' }),
		title: varchar('title', { length: 120 }).notNull(),
		slug: varchar('slug', { length: 32 }).notNull(),
		isPublished: boolean('is_published').notNull().default(false),
		themeConfig: jsonb('theme_config').$type<LandingTheme>().notNull(),
		deletedAt: timestamp('deleted_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [
		uniqueIndex('landing_pages_slug_idx').on(t.slug),
		index('landing_pages_owner_token_idx').on(t.ownerToken),
		index('landing_pages_qr_code_id_idx').on(t.qrCodeId)
	]
);

export const landingBlocks = pgTable(
	'landing_blocks',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		pageId: uuid('page_id')
			.notNull()
			.references(() => landingPages.id, { onDelete: 'cascade' }),
		type: blockTypeEnum('type').notNull(),
		content: jsonb('content').$type<BlockContent>().notNull(),
		sortOrder: integer('sort_order').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [index('landing_blocks_page_order_idx').on(t.pageId, t.sortOrder)]
);

export type QrCode = typeof qrCodes.$inferSelect;
export type NewQrCode = typeof qrCodes.$inferInsert;
export type QrScan = typeof qrScans.$inferSelect;
export type LandingPage = typeof landingPages.$inferSelect;
export type LandingBlock = typeof landingBlocks.$inferSelect;
