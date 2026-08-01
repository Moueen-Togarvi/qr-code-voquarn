/**
 * Backfills device_type/os/browser for qr_scans rows logged before Phase 2's
 * enrichment shipped.
 *
 * Phase 1 already stored `user_agent` on every scan — the analytics columns
 * added in Phase 2 (device_type/os/browser) are pure functions of that string,
 * so historical scans don't have to sit unlabeled in the device/OS/browser
 * breakdowns. (`country` can't be backfilled the same way: the raw IP it
 * would need was hashed and discarded at scan time, by design — G3.)
 *
 * Idempotent and safe to re-run: only touches rows where device_type IS NULL
 * AND user_agent IS NOT NULL, so it only ever affects genuinely pre-Phase-2
 * rows.
 *
 *   node --env-file=.env --experimental-strip-types scripts/backfill-scan-enrichment.mjs
 */
import dns from 'node:dns';
import net from 'node:net';

dns.setDefaultResultOrder('ipv4first');
net.setDefaultAutoSelectFamily?.(false);

const { neonConfig, neon } = await import('@neondatabase/serverless');
const { drizzle } = await import('drizzle-orm/neon-http');
const { retryingFetch } = await import('../src/lib/server/db/neon-fetch.ts');
const schema = await import('../src/lib/server/db/schema.ts');
const { parseUserAgent } = await import('../src/lib/analytics/ua.ts');
const { isNull, isNotNull, and, eq } = await import('drizzle-orm');

if (!process.env.DATABASE_URL) {
	console.error('DATABASE_URL is not set — see .env.example');
	process.exit(1);
}

neonConfig.fetchFunction = retryingFetch;
const db = drizzle(neon(process.env.DATABASE_URL), { schema });

const BATCH_SIZE = 500;
let updated = 0;

for (;;) {
	const batch = await db
		.select({ id: schema.qrScans.id, userAgent: schema.qrScans.userAgent })
		.from(schema.qrScans)
		.where(and(isNull(schema.qrScans.deviceType), isNotNull(schema.qrScans.userAgent)))
		.limit(BATCH_SIZE);

	if (batch.length === 0) break;

	for (const row of batch) {
		const { deviceType, os, browser } = parseUserAgent(row.userAgent);
		await db
			.update(schema.qrScans)
			.set({ deviceType, os, browser })
			.where(eq(schema.qrScans.id, row.id));
		updated++;
	}

	console.log(`  backfilled ${updated} row(s)...`);
	if (batch.length < BATCH_SIZE) break;
}

console.log(`✔ done — ${updated} row(s) backfilled`);
