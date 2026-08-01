/**
 * Date-range and bucketing logic, shared between the API (resolving what a
 * request is actually allowed to query) and the dashboard (rendering the same
 * range picker). Pure and UTC-based throughout — the service layer's SQL uses
 * `scanned_at AT TIME ZONE 'UTC'` before `date_trunc`, specifically so
 * Postgres's bucket boundaries line up with `generateBuckets()` here, no
 * matter what timezone the Postgres session defaults to.
 */

export const RANGE_PRESETS = ['7d', '30d', '90d', 'custom'] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

export const GRANULARITIES = ['hourly', 'daily', 'weekly', 'monthly'] as const;
export type Granularity = (typeof GRANULARITIES)[number];

export interface ResolvedRange {
	from: Date;
	to: Date;
}

const DAY_MS = 86_400_000;
const PRESET_DAYS: Record<Exclude<RangePreset, 'custom'>, number> = {
	'7d': 7,
	'30d': 30,
	'90d': 90
};

/**
 * Plan requirement: "date-range queries hamesha bounded" — no matter what a
 * caller asks for, a query can never reach further back than this.
 */
export const MAX_RANGE_DAYS = 366;

/**
 * Resolves a preset or custom range into concrete bounds. Never throws: bad
 * input (unparseable dates, a future `to`, `from` after `to`, a span past the
 * cap) is corrected rather than rejected, because a "fix a query param" error
 * is a worse experience on a dashboard than just showing the nearest sane
 * range.
 */
export function resolveRange(
	preset: RangePreset,
	fromParam?: string | null,
	toParam?: string | null,
	now: Date = new Date()
): ResolvedRange {
	if (preset !== 'custom') {
		const days = PRESET_DAYS[preset];
		return { from: new Date(now.getTime() - days * DAY_MS), to: now };
	}

	let from = fromParam ? new Date(fromParam) : new Date(now.getTime() - 30 * DAY_MS);
	let to = toParam ? new Date(toParam) : now;

	if (Number.isNaN(from.getTime())) from = new Date(now.getTime() - 30 * DAY_MS);
	if (Number.isNaN(to.getTime())) to = now;
	if (to.getTime() > now.getTime()) to = now;
	if (from.getTime() > to.getTime()) [from, to] = [to, from];

	const earliestAllowed = new Date(to.getTime() - MAX_RANGE_DAYS * DAY_MS);
	if (from.getTime() < earliestAllowed.getTime()) from = earliestAllowed;

	return { from, to };
}

/** Bucket boundaries a request at this granularity could produce; used to auto-coarsen. */
const MAX_BUCKETS = 400;

/**
 * Widens the granularity if the requested one would produce an unreasonable
 * number of buckets for the range (e.g. hourly over 90 days) — a defensive
 * cap, not a UI restriction; the dashboard itself only ever offers sane
 * combinations.
 */
export function boundedGranularity(range: ResolvedRange, requested: Granularity): Granularity {
	const spanMs = range.to.getTime() - range.from.getTime();
	const order: Granularity[] = ['hourly', 'daily', 'weekly', 'monthly'];
	const bucketMs: Record<Granularity, number> = {
		hourly: 3_600_000,
		daily: DAY_MS,
		weekly: DAY_MS * 7,
		monthly: DAY_MS * 30
	};

	let index = order.indexOf(requested);
	while (index < order.length - 1 && spanMs / bucketMs[order[index]] > MAX_BUCKETS) {
		index++;
	}
	return order[index];
}

export function bucketStart(date: Date, granularity: Granularity): Date {
	const d = new Date(date);
	switch (granularity) {
		case 'hourly':
			d.setUTCMinutes(0, 0, 0);
			return d;
		case 'daily':
			d.setUTCHours(0, 0, 0, 0);
			return d;
		case 'weekly': {
			d.setUTCHours(0, 0, 0, 0);
			const day = d.getUTCDay(); // 0 = Sunday
			const diffToMonday = day === 0 ? -6 : 1 - day;
			d.setUTCDate(d.getUTCDate() + diffToMonday);
			return d;
		}
		case 'monthly':
			d.setUTCHours(0, 0, 0, 0);
			d.setUTCDate(1);
			return d;
	}
}

function nextBucket(date: Date, granularity: Granularity): Date {
	const d = new Date(date);
	switch (granularity) {
		case 'hourly':
			d.setUTCHours(d.getUTCHours() + 1);
			return d;
		case 'daily':
			d.setUTCDate(d.getUTCDate() + 1);
			return d;
		case 'weekly':
			d.setUTCDate(d.getUTCDate() + 7);
			return d;
		case 'monthly':
			d.setUTCMonth(d.getUTCMonth() + 1);
			return d;
	}
}

/** Every bucket boundary in `[from, to]`, so the chart never shows gaps for silent zero-scan buckets. */
export function generateBuckets(from: Date, to: Date, granularity: Granularity): Date[] {
	const buckets: Date[] = [];
	let cursor = bucketStart(from, granularity);
	const end = bucketStart(to, granularity);
	let guard = 0;

	while (cursor.getTime() <= end.getTime() && guard < MAX_BUCKETS * 4) {
		buckets.push(new Date(cursor));
		cursor = nextBucket(cursor, granularity);
		guard++;
	}
	return buckets;
}
