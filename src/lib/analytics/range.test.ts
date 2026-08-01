import { describe, expect, it } from 'vitest';
import {
	MAX_RANGE_DAYS,
	boundedGranularity,
	bucketStart,
	generateBuckets,
	resolveRange
} from './range';

const NOW = new Date('2026-08-15T12:00:00Z');

describe('resolveRange — presets', () => {
	it('resolves 7d/30d/90d relative to now', () => {
		expect(resolveRange('7d', null, null, NOW).from.toISOString()).toBe('2026-08-08T12:00:00.000Z');
		expect(resolveRange('30d', null, null, NOW).from.toISOString()).toBe(
			'2026-07-16T12:00:00.000Z'
		);
		expect(resolveRange('90d', null, null, NOW).to.toISOString()).toBe(NOW.toISOString());
	});
});

describe('resolveRange — custom', () => {
	it('uses the given bounds when both are valid', () => {
		const r = resolveRange('custom', '2026-08-01T00:00:00Z', '2026-08-10T00:00:00Z', NOW);
		expect(r.from.toISOString()).toBe('2026-08-01T00:00:00.000Z');
		expect(r.to.toISOString()).toBe('2026-08-10T00:00:00.000Z');
	});

	it('falls back to a 30-day window for unparseable dates instead of throwing', () => {
		const r = resolveRange('custom', 'not-a-date', 'also-not-a-date', NOW);
		expect(r.to.toISOString()).toBe(NOW.toISOString());
		expect(r.from.toISOString()).toBe('2026-07-16T12:00:00.000Z');
	});

	it('clamps a future "to" back to now — no querying data that cannot exist yet', () => {
		const r = resolveRange('custom', '2026-08-01T00:00:00Z', '2099-01-01T00:00:00Z', NOW);
		expect(r.to.toISOString()).toBe(NOW.toISOString());
	});

	it('swaps from/to when reversed rather than erroring', () => {
		const r = resolveRange('custom', '2026-08-10T00:00:00Z', '2026-08-01T00:00:00Z', NOW);
		expect(r.from.toISOString()).toBe('2026-08-01T00:00:00.000Z');
		expect(r.to.toISOString()).toBe('2026-08-10T00:00:00.000Z');
	});

	// The load-bearing guarantee: no caller can ever make a query span more
	// than MAX_RANGE_DAYS, however it phrases the request.
	it('clamps "from" so the span never exceeds MAX_RANGE_DAYS', () => {
		const r = resolveRange('custom', '2000-01-01T00:00:00Z', '2026-08-15T00:00:00Z', NOW);
		const spanDays = (r.to.getTime() - r.from.getTime()) / 86_400_000;
		expect(spanDays).toBeLessThanOrEqual(MAX_RANGE_DAYS);
	});
});

describe('boundedGranularity', () => {
	it('leaves a reasonable combination untouched', () => {
		const range = resolveRange('7d', null, null, NOW);
		expect(boundedGranularity(range, 'hourly')).toBe('hourly');
	});

	// Hourly over 90 days would be >2000 buckets — must widen automatically.
	it('coarsens hourly-over-90-days down to something bounded', () => {
		const range = resolveRange('90d', null, null, NOW);
		const result = boundedGranularity(range, 'hourly');
		expect(result).not.toBe('hourly');
	});

	it('never widens past monthly', () => {
		// Constructed directly rather than via resolveRange, whose own
		// MAX_RANGE_DAYS clamp would cap this before boundedGranularity's
		// ceiling was even exercised — this isolates the two guarantees.
		const range = { from: new Date('1990-01-01T00:00:00Z'), to: NOW };
		expect(boundedGranularity(range, 'hourly')).toBe('monthly');
	});
});

describe('bucketStart', () => {
	it('truncates to the top of the hour/day', () => {
		const d = new Date('2026-08-15T14:37:22.123Z');
		expect(bucketStart(d, 'hourly').toISOString()).toBe('2026-08-15T14:00:00.000Z');
		expect(bucketStart(d, 'daily').toISOString()).toBe('2026-08-15T00:00:00.000Z');
	});

	it('truncates weekly to the preceding Monday (ISO week)', () => {
		// 2026-08-15 is a Saturday.
		expect(bucketStart(new Date('2026-08-15T14:00:00Z'), 'weekly').toISOString()).toBe(
			'2026-08-10T00:00:00.000Z'
		);
	});

	it('truncates monthly to the 1st', () => {
		expect(bucketStart(new Date('2026-08-15T14:00:00Z'), 'monthly').toISOString()).toBe(
			'2026-08-01T00:00:00.000Z'
		);
	});
});

describe('generateBuckets', () => {
	it('produces one entry per day for a daily 7-day range, inclusive', () => {
		const from = new Date('2026-08-01T00:00:00Z');
		const to = new Date('2026-08-07T00:00:00Z');
		const buckets = generateBuckets(from, to, 'daily');
		expect(buckets).toHaveLength(7);
		expect(buckets[0].toISOString()).toBe('2026-08-01T00:00:00.000Z');
		expect(buckets.at(-1)!.toISOString()).toBe('2026-08-07T00:00:00.000Z');
	});

	it('never leaves a gap — every bucket is exactly one step from the next', () => {
		const buckets = generateBuckets(
			new Date('2026-08-01T00:00:00Z'),
			new Date('2026-08-05T00:00:00Z'),
			'daily'
		);
		for (let i = 1; i < buckets.length; i++) {
			expect(buckets[i].getTime() - buckets[i - 1].getTime()).toBe(86_400_000);
		}
	});
});
