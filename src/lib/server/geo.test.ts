import { describe, expect, it } from 'vitest';
import { countryFromIp } from './geo';

describe('countryFromIp', () => {
	it('resolves a known public address to its country', () => {
		// 8.8.8.8 is Google's public DNS; stable enough in geoip-lite's
		// bundled database to assert on.
		expect(countryFromIp('8.8.8.8')).toBe('US');
	});

	it('returns null for private/unroutable addresses rather than guessing', () => {
		expect(countryFromIp('192.168.1.1')).toBeNull();
		expect(countryFromIp('127.0.0.1')).toBeNull();
	});

	it('returns null for a missing address', () => {
		expect(countryFromIp(null)).toBeNull();
	});

	// G3 boundary check: this module must never surface anything finer than
	// country. If a future edit starts returning city/coordinates, this is
	// the test that should catch it.
	it('only ever returns a 2-letter country code, never city-level detail', () => {
		const result = countryFromIp('8.8.8.8');
		expect(result).toMatch(/^[A-Z]{2}$/);
	});
});
