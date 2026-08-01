import { describe, expect, it } from 'vitest';
import { formatBucketLabel, formatCountryName, formatNumber, formatPercent } from './format';

describe('formatBucketLabel', () => {
	const d = new Date('2026-08-15T14:30:00Z');

	it('formats each granularity distinctly', () => {
		expect(formatBucketLabel(d, 'hourly', 'en')).toContain('30');
		expect(formatBucketLabel(d, 'daily', 'en')).toContain('15');
		expect(formatBucketLabel(d, 'monthly', 'en')).toContain('2026');
	});
});

describe('formatNumber', () => {
	it('applies locale grouping', () => {
		expect(formatNumber(12345, 'en-US')).toBe('12,345');
	});
});

describe('formatPercent', () => {
	it('renders a dash for null rather than a fake 0%', () => {
		expect(formatPercent(null, 'en')).toBe('—');
	});

	it('signs positive and negative values', () => {
		expect(formatPercent(42, 'en')).toBe('+42%');
		expect(formatPercent(-13.4, 'en')).toBe('-13.4%');
		expect(formatPercent(0, 'en')).toBe('0%');
	});
});

describe('formatCountryName', () => {
	it('expands a country code to a readable name', () => {
		expect(formatCountryName('GB', 'en')).toBe('United Kingdom');
		expect(formatCountryName('US', 'en')).toBe('United States');
	});

	it('falls back to the raw code when Intl.DisplayNames rejects it outright', () => {
		// A code shaped nothing like a real region — Intl throws rather than
		// resolving it, which is exactly the path the try/catch exists for.
		expect(formatCountryName('XX1', 'en')).toBe('XX1');
	});
});
