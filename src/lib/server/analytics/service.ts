import { and, count, countDistinct, desc, eq, gte, isNotNull, isNull, lte, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { qrCodes, qrScans } from '$lib/server/db/schema';
import { generateBuckets, type Granularity, type ResolvedRange } from '$lib/analytics/range';
import type { DeviceType } from '$lib/analytics/ua';

/**
 * Every function in this module takes `ownerToken` and joins scans through
 * `qr_codes` filtered to it — this is the entire security boundary for
 * analytics. Unlike the Phase 1 dashboard (where a wrong owner just gets a 404
 * on one code), a mistake here would leak aggregate scan data across the
 * *whole platform*, not one row. There is no "trust the caller" path: even an
 * attacker-supplied `codeId` is safe, because the join silently produces zero
 * rows for a code that isn't theirs rather than ever crossing the boundary.
 */
function scanScope(ownerToken: string, range: ResolvedRange, codeId?: string) {
	const conditions = [
		eq(qrCodes.ownerToken, ownerToken),
		isNull(qrCodes.deletedAt),
		gte(qrScans.scannedAt, range.from),
		lte(qrScans.scannedAt, range.to)
	];
	if (codeId) conditions.push(eq(qrCodes.id, codeId));
	return and(...conditions)!;
}

export interface GeoRow {
	country: string;
	scans: number;
}
export interface DeviceRow {
	deviceType: DeviceType;
	scans: number;
}
export interface NamedCountRow {
	name: string;
	scans: number;
}
export interface TrendResult {
	current: number;
	previous: number;
	/** null when there is no prior-period baseline to compare against (division by zero is not "0% change"). */
	percentChange: number | null;
}
export interface TopCode {
	id: string;
	title: string;
	scans: number;
}
export interface SummaryResult {
	totalScans: number;
	/**
	 * `ip_hash` rotates daily (G3), so the same visitor produces a different
	 * hash on different days — counting distinct hashes across a multi-day
	 * range would overcount. This sums *daily* distinct-hash counts instead,
	 * which is internally consistent with that rotation, at the cost of
	 * double-counting a return visitor who comes back on a later day. It is an
	 * estimate, not a dedup, and the UI must label it that way.
	 */
	uniqueIshScans: number;
	/** null when scoped to a single code — "active codes" isn't a per-code concept. */
	activeCodes: number | null;
	/** null when scoped to a single code, or when nothing has been scanned yet. */
	topCode: TopCode | null;
	trend: TrendResult;
	geo: GeoRow[];
	devices: DeviceRow[];
	os: NamedCountRow[];
	browsers: NamedCountRow[];
}
export interface TimeseriesPoint {
	bucket: Date;
	scans: number;
}

/** Shared by the API route and the page load — a browser with no owner-token cookie yet never touches the database. */
export function emptySummary(codeId?: string): SummaryResult {
	return {
		totalScans: 0,
		uniqueIshScans: 0,
		activeCodes: codeId ? null : 0,
		topCode: null,
		trend: { current: 0, previous: 0, percentChange: null },
		geo: [],
		devices: [],
		os: [],
		browsers: []
	};
}

async function totalScans(ownerToken: string, range: ResolvedRange, codeId?: string): Promise<number> {
	const [row] = await db
		.select({ n: count() })
		.from(qrScans)
		.innerJoin(qrCodes, eq(qrScans.qrCodeId, qrCodes.id))
		.where(scanScope(ownerToken, range, codeId));
	return row?.n ?? 0;
}

async function uniqueIshScans(
	ownerToken: string,
	range: ResolvedRange,
	codeId?: string
): Promise<number> {
	const day = sql`date_trunc('day', ${qrScans.scannedAt} AT TIME ZONE 'UTC')`;
	const rows = await db
		.select({ n: countDistinct(qrScans.ipHash) })
		.from(qrScans)
		.innerJoin(qrCodes, eq(qrScans.qrCodeId, qrCodes.id))
		.where(and(scanScope(ownerToken, range, codeId), isNotNull(qrScans.ipHash)))
		.groupBy(day);
	return rows.reduce((sum, r) => sum + r.n, 0);
}

async function activeCodesCount(ownerToken: string): Promise<number> {
	const [row] = await db
		.select({ n: count() })
		.from(qrCodes)
		.where(and(eq(qrCodes.ownerToken, ownerToken), isNull(qrCodes.deletedAt), eq(qrCodes.isActive, true)));
	return row?.n ?? 0;
}

async function topCode(ownerToken: string, range: ResolvedRange): Promise<TopCode | null> {
	const scanCount = count(qrScans.id);
	const [row] = await db
		.select({ id: qrCodes.id, title: qrCodes.title, scans: scanCount })
		.from(qrCodes)
		.leftJoin(
			qrScans,
			and(eq(qrScans.qrCodeId, qrCodes.id), gte(qrScans.scannedAt, range.from), lte(qrScans.scannedAt, range.to))
		)
		.where(and(eq(qrCodes.ownerToken, ownerToken), isNull(qrCodes.deletedAt)))
		.groupBy(qrCodes.id, qrCodes.title)
		.orderBy(desc(scanCount))
		.limit(1);

	// A "top code" with zero scans isn't a meaningful answer to "what's
	// performing best" — there's nothing to report yet.
	return row && row.scans > 0 ? row : null;
}

async function geoBreakdown(
	ownerToken: string,
	range: ResolvedRange,
	codeId?: string,
	limit = 20
): Promise<GeoRow[]> {
	const rows = await db
		.select({ country: qrScans.country, scans: count() })
		.from(qrScans)
		.innerJoin(qrCodes, eq(qrScans.qrCodeId, qrCodes.id))
		.where(and(scanScope(ownerToken, range, codeId), isNotNull(qrScans.country)))
		.groupBy(qrScans.country)
		.orderBy(desc(count()))
		.limit(limit);
	return rows.map((r) => ({ country: r.country!, scans: r.scans }));
}

async function deviceBreakdown(
	ownerToken: string,
	range: ResolvedRange,
	codeId?: string
): Promise<DeviceRow[]> {
	const rows = await db
		.select({ deviceType: qrScans.deviceType, scans: count() })
		.from(qrScans)
		.innerJoin(qrCodes, eq(qrScans.qrCodeId, qrCodes.id))
		.where(and(scanScope(ownerToken, range, codeId), isNotNull(qrScans.deviceType)))
		.groupBy(qrScans.deviceType)
		.orderBy(desc(count()));
	return rows.map((r) => ({ deviceType: r.deviceType!, scans: r.scans }));
}

async function osBreakdown(
	ownerToken: string,
	range: ResolvedRange,
	codeId?: string,
	limit = 10
): Promise<NamedCountRow[]> {
	const rows = await db
		.select({ name: qrScans.os, scans: count() })
		.from(qrScans)
		.innerJoin(qrCodes, eq(qrScans.qrCodeId, qrCodes.id))
		.where(and(scanScope(ownerToken, range, codeId), isNotNull(qrScans.os)))
		.groupBy(qrScans.os)
		.orderBy(desc(count()))
		.limit(limit);
	return rows.map((r) => ({ name: r.name!, scans: r.scans }));
}

async function browserBreakdown(
	ownerToken: string,
	range: ResolvedRange,
	codeId?: string,
	limit = 10
): Promise<NamedCountRow[]> {
	const rows = await db
		.select({ name: qrScans.browser, scans: count() })
		.from(qrScans)
		.innerJoin(qrCodes, eq(qrScans.qrCodeId, qrCodes.id))
		.where(and(scanScope(ownerToken, range, codeId), isNotNull(qrScans.browser)))
		.groupBy(qrScans.browser)
		.orderBy(desc(count()))
		.limit(limit);
	return rows.map((r) => ({ name: r.name!, scans: r.scans }));
}

/**
 * Fixed "this week vs last week", independent of whatever range the dashboard
 * is showing — a trend indicator answers "is this getting better lately?",
 * not "compare my custom range to the one before it". `now` is threaded in
 * from the caller (rather than each function defaulting to its own
 * `new Date()`) so a single `getSummary()` call is internally consistent, and
 * so this is deterministic under test.
 */
async function weekOverWeekTrend(ownerToken: string, now: Date, codeId?: string): Promise<TrendResult> {
	const weekMs = 7 * 86_400_000;
	const thisWeek = { from: new Date(now.getTime() - weekMs), to: now };
	const lastWeek = { from: new Date(now.getTime() - 2 * weekMs), to: new Date(now.getTime() - weekMs) };

	const [current, previous] = await Promise.all([
		totalScans(ownerToken, thisWeek, codeId),
		totalScans(ownerToken, lastWeek, codeId)
	]);

	const percentChange = previous === 0 ? (current === 0 ? 0 : null) : ((current - previous) / previous) * 100;
	return { current, previous, percentChange };
}

const TRUNC_UNIT: Record<Granularity, string> = {
	hourly: 'hour',
	daily: 'day',
	weekly: 'week',
	monthly: 'month'
};

export async function getTimeseries(
	ownerToken: string,
	range: ResolvedRange,
	granularity: Granularity,
	codeId?: string
): Promise<TimeseriesPoint[]> {
	// The unit has to be `sql.raw` (inlined literal text), not an interpolated
	// parameter: a bound parameter gets a fresh placeholder every time this
	// expression is referenced, so the SELECT and GROUP BY copies end up as
	// two different placeholders to Postgres even though they'd evaluate to
	// the same value — "column must appear in GROUP BY". `TRUNC_UNIT` is a
	// fixed internal lookup, never user input, so inlining it is safe.
	const bucketExpr = sql<string>`date_trunc(${sql.raw(`'${TRUNC_UNIT[granularity]}'`)}, ${qrScans.scannedAt} AT TIME ZONE 'UTC')`;

	const rows = await db
		.select({ bucket: bucketExpr, scans: count() })
		.from(qrScans)
		.innerJoin(qrCodes, eq(qrScans.qrCodeId, qrCodes.id))
		.where(scanScope(ownerToken, range, codeId))
		.groupBy(bucketExpr);

	// Postgres only returns buckets that had at least one scan; the chart
	// needs every bucket in range, or a quiet week reads as missing data
	// instead of zero. The driver returns the timestamp as "YYYY-MM-DD
	// HH:MM:SS" (space-separated, no zone) — normalise to strict ISO before
	// parsing rather than relying on Date's lenient (non-standard) fallback.
	const counts = new Map(
		rows.map((r) => [new Date(`${r.bucket.replace(' ', 'T')}Z`).getTime(), r.scans])
	);
	return generateBuckets(range.from, range.to, granularity).map((bucket) => ({
		bucket,
		scans: counts.get(bucket.getTime()) ?? 0
	}));
}

export async function getSummary(
	ownerToken: string,
	range: ResolvedRange,
	codeId?: string,
	now: Date = new Date()
): Promise<SummaryResult> {
	const [scans, uniques, geo, devices, os, browsers, trend, activeCodes, top] = await Promise.all([
		totalScans(ownerToken, range, codeId),
		uniqueIshScans(ownerToken, range, codeId),
		geoBreakdown(ownerToken, range, codeId),
		deviceBreakdown(ownerToken, range, codeId),
		osBreakdown(ownerToken, range, codeId),
		browserBreakdown(ownerToken, range, codeId),
		weekOverWeekTrend(ownerToken, now, codeId),
		codeId ? Promise.resolve(null) : activeCodesCount(ownerToken),
		codeId ? Promise.resolve(null) : topCode(ownerToken, range)
	]);

	return {
		totalScans: scans,
		uniqueIshScans: uniques,
		activeCodes,
		topCode: top,
		trend,
		geo,
		devices,
		os,
		browsers
	};
}

export interface ExportRow {
	title: string;
	scannedAt: Date;
	country: string | null;
	deviceType: DeviceType | null;
	os: string | null;
	browser: string | null;
	referrer: string | null;
}

/** Hard cap so an export can't turn into an unbounded table scan. */
const EXPORT_ROW_LIMIT = 50_000;

export async function getExportRows(
	ownerToken: string,
	range: ResolvedRange,
	codeId?: string
): Promise<ExportRow[]> {
	return db
		.select({
			title: qrCodes.title,
			scannedAt: qrScans.scannedAt,
			country: qrScans.country,
			deviceType: qrScans.deviceType,
			os: qrScans.os,
			browser: qrScans.browser,
			referrer: qrScans.referrer
		})
		.from(qrScans)
		.innerJoin(qrCodes, eq(qrScans.qrCodeId, qrCodes.id))
		.where(scanScope(ownerToken, range, codeId))
		.orderBy(desc(qrScans.scannedAt))
		.limit(EXPORT_ROW_LIMIT);
}
