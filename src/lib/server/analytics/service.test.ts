import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '$lib/server/db/schema';
import { applyMigrations } from '$lib/server/db/test-migrate';
import { DEFAULT_DESIGN } from '$lib/qr/design';
import { resolveRange } from '$lib/analytics/range';

const client = new PGlite();
const testDb = drizzle(client, { schema });

vi.mock('$lib/server/db', () => ({ db: testDb, schema }));

const { getSummary, getTimeseries, getExportRows } = await import('./service');

const OWNER_A = 'owner-aaa';
const OWNER_B = 'owner-bbb';
const NOW = new Date('2026-08-15T12:00:00Z');

beforeAll(async () => {
	await applyMigrations(client);
});

beforeEach(async () => {
	await client.exec('TRUNCATE TABLE qr_scans, qr_codes CASCADE');
});

async function makeCode(owner: string, title = 'Campaign', overrides: Partial<typeof schema.qrCodes.$inferInsert> = {}) {
	const [row] = await testDb
		.insert(schema.qrCodes)
		.values({
			ownerToken: owner,
			type: 'dynamic',
			title,
			shortSlug: Math.random().toString(36).slice(2, 9),
			destinationUrl: 'https://example.com',
			designConfig: DEFAULT_DESIGN,
			...overrides
		})
		.returning();
	return row!;
}

async function scan(
	codeId: string,
	overrides: Partial<typeof schema.qrScans.$inferInsert> = {}
) {
	await testDb.insert(schema.qrScans).values({
		qrCodeId: codeId,
		scannedAt: NOW,
		ipHash: 'a'.repeat(64),
		deviceType: 'mobile',
		os: 'iOS',
		browser: 'Safari',
		country: 'GB',
		...overrides
	});
}

describe('ownership scoping — the critical boundary', () => {
	it('never includes another owner\'s scans in totals', async () => {
		const codeA = await makeCode(OWNER_A);
		const codeB = await makeCode(OWNER_B);
		await scan(codeA.id);
		await scan(codeB.id);
		await scan(codeB.id);

		const range = resolveRange('30d', null, null, NOW);
		const summaryA = await getSummary(OWNER_A, range, undefined, NOW);
		const summaryB = await getSummary(OWNER_B, range, undefined, NOW);

		expect(summaryA.totalScans).toBe(1);
		expect(summaryB.totalScans).toBe(2);
	});

	it('an attacker-supplied codeId belonging to someone else yields zero, not their data', async () => {
		const codeB = await makeCode(OWNER_B);
		await scan(codeB.id);
		await scan(codeB.id);

		const range = resolveRange('30d', null, null, NOW);
		// OWNER_A has no codes at all, but passes B's real code id.
		const summary = await getSummary(OWNER_A, range, codeB.id, NOW);

		expect(summary.totalScans).toBe(0);
		expect(summary.geo).toEqual([]);
	});

	it('excludes scans belonging to a soft-deleted code', async () => {
		const code = await makeCode(OWNER_A, 'Deleted', { deletedAt: new Date() });
		await scan(code.id);

		const range = resolveRange('30d', null, null, NOW);
		expect((await getSummary(OWNER_A, range, undefined, NOW)).totalScans).toBe(0);
	});

	it('scopes CSV export rows the same way', async () => {
		const codeA = await makeCode(OWNER_A);
		const codeB = await makeCode(OWNER_B);
		await scan(codeA.id);
		await scan(codeB.id);

		const range = resolveRange('30d', null, null, NOW);
		const rows = await getExportRows(OWNER_A, range);
		expect(rows).toHaveLength(1);
	});
});

describe('summary aggregates', () => {
	it('counts active codes and finds the top-scanning code', async () => {
		const winner = await makeCode(OWNER_A, 'Winner');
		const loser = await makeCode(OWNER_A, 'Loser', { isActive: false });
		await scan(winner.id);
		await scan(winner.id);
		await scan(loser.id);

		const range = resolveRange('30d', null, null, NOW);
		const summary = await getSummary(OWNER_A, range, undefined, NOW);

		expect(summary.activeCodes).toBe(1);
		expect(summary.topCode).toEqual({ id: winner.id, title: 'Winner', scans: 2 });
	});

	it('returns null topCode/activeCodes when nothing has been scanned or created', async () => {
		const range = resolveRange('30d', null, null, NOW);
		const summary = await getSummary(OWNER_A, range, undefined, NOW);
		expect(summary.topCode).toBeNull();
		expect(summary.activeCodes).toBe(0);
	});

	it('omits activeCodes/topCode when scoped to a single code', async () => {
		const code = await makeCode(OWNER_A);
		await scan(code.id);
		const range = resolveRange('30d', null, null, NOW);
		const summary = await getSummary(OWNER_A, range, code.id, NOW);
		expect(summary.activeCodes).toBeNull();
		expect(summary.topCode).toBeNull();
	});

	it('breaks down by country, device, os and browser, excluding nulls', async () => {
		const code = await makeCode(OWNER_A);
		await scan(code.id, { country: 'GB', deviceType: 'mobile', os: 'iOS', browser: 'Safari' });
		await scan(code.id, { country: 'GB', deviceType: 'desktop', os: 'Windows', browser: 'Chrome' });
		await scan(code.id, { country: null, deviceType: null, os: null, browser: null });

		const range = resolveRange('30d', null, null, NOW);
		const summary = await getSummary(OWNER_A, range, undefined, NOW);

		expect(summary.totalScans).toBe(3);
		expect(summary.geo).toEqual([{ country: 'GB', scans: 2 }]);
		expect(summary.devices.map((d) => d.deviceType).sort()).toEqual(['desktop', 'mobile']);
	});

	// G3: the daily rotation of ip_hash means the same visitor across two
	// days must NOT collapse into one — this is what makes it an "estimate",
	// not a true dedup, and the test locks in that specific behaviour.
	it('unique-ish scans sums per-day distinct hashes rather than deduping across the whole range', async () => {
		const code = await makeCode(OWNER_A);
		const day1 = new Date('2026-08-10T10:00:00Z');
		const day2 = new Date('2026-08-11T10:00:00Z');
		const sameHash = 'a'.repeat(64);

		// Same hash on two different days — a real rotating-hash scenario for
		// one returning visitor.
		await scan(code.id, { scannedAt: day1, ipHash: sameHash });
		await scan(code.id, { scannedAt: day2, ipHash: sameHash });
		// Two distinct visitors on day1.
		await scan(code.id, { scannedAt: day1, ipHash: 'b'.repeat(64) });

		const range = resolveRange('30d', null, null, NOW);
		const summary = await getSummary(OWNER_A, range, undefined, NOW);

		// day1: 2 distinct hashes, day2: 1 distinct hash -> sum = 3, even
		// though only 2 "real" ip_hash values exist across the whole range.
		expect(summary.uniqueIshScans).toBe(3);
	});

	it('reports week-over-week trend with a null percentChange when there is no prior baseline', async () => {
		const code = await makeCode(OWNER_A);
		await scan(code.id, { scannedAt: new Date(NOW.getTime() - 86_400_000) }); // yesterday, this week

		const range = resolveRange('30d', null, null, NOW);
		const summary = await getSummary(OWNER_A, range, undefined, NOW);

		expect(summary.trend.current).toBe(1);
		expect(summary.trend.previous).toBe(0);
		expect(summary.trend.percentChange).toBeNull();
	});

	it('computes a real percentChange when both weeks have data', async () => {
		const code = await makeCode(OWNER_A);
		const lastWeek = new Date(NOW.getTime() - 10 * 86_400_000);
		const thisWeek = new Date(NOW.getTime() - 1 * 86_400_000);
		await scan(code.id, { scannedAt: lastWeek });
		await scan(code.id, { scannedAt: lastWeek });
		await scan(code.id, { scannedAt: thisWeek });
		await scan(code.id, { scannedAt: thisWeek });
		await scan(code.id, { scannedAt: thisWeek });
		await scan(code.id, { scannedAt: thisWeek });

		const range = resolveRange('30d', null, null, NOW);
		const summary = await getSummary(OWNER_A, range, undefined, NOW);

		expect(summary.trend.current).toBe(4);
		expect(summary.trend.previous).toBe(2);
		expect(summary.trend.percentChange).toBe(100);
	});
});

describe('time series', () => {
	it('zero-fills buckets that had no scans', async () => {
		const code = await makeCode(OWNER_A);
		await scan(code.id, { scannedAt: new Date('2026-08-01T10:00:00Z') });
		await scan(code.id, { scannedAt: new Date('2026-08-03T10:00:00Z') });

		const range = resolveRange('custom', '2026-08-01T00:00:00Z', '2026-08-04T00:00:00Z', NOW);
		const series = await getTimeseries(OWNER_A, range, 'daily');

		expect(series).toHaveLength(4);
		expect(series.map((p) => p.scans)).toEqual([1, 0, 1, 0]);
	});

	it('buckets fall on exact UTC day boundaries', async () => {
		const code = await makeCode(OWNER_A);
		await scan(code.id, { scannedAt: new Date('2026-08-02T23:59:59Z') });

		const range = resolveRange('custom', '2026-08-01T00:00:00Z', '2026-08-03T00:00:00Z', NOW);
		const series = await getTimeseries(OWNER_A, range, 'daily');

		const hit = series.find((p) => p.scans === 1);
		expect(hit?.bucket.toISOString()).toBe('2026-08-02T00:00:00.000Z');
	});

	it('only counts the requesting owner\'s scans in the series', async () => {
		const codeA = await makeCode(OWNER_A);
		const codeB = await makeCode(OWNER_B);
		await scan(codeA.id, { scannedAt: new Date('2026-08-01T10:00:00Z') });
		await scan(codeB.id, { scannedAt: new Date('2026-08-01T10:00:00Z') });
		await scan(codeB.id, { scannedAt: new Date('2026-08-01T10:00:00Z') });

		const range = resolveRange('custom', '2026-08-01T00:00:00Z', '2026-08-02T00:00:00Z', NOW);
		const series = await getTimeseries(OWNER_A, range, 'daily');

		expect(series.reduce((sum, p) => sum + p.scans, 0)).toBe(1);
	});
});

describe('export rows', () => {
	it('excludes ip_hash from the exported shape entirely', async () => {
		const code = await makeCode(OWNER_A);
		await scan(code.id);

		const range = resolveRange('30d', null, null, NOW);
		const rows = await getExportRows(OWNER_A, range);

		expect(rows).toHaveLength(1);
		expect(rows[0]).not.toHaveProperty('ipHash');
		expect(Object.keys(rows[0]!).sort()).toEqual(
			['browser', 'country', 'deviceType', 'os', 'referrer', 'scannedAt', 'title'].sort()
		);
	});
});
