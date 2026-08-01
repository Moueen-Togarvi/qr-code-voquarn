import { describe, expect, it } from 'vitest';
import { hashIpWith, truncateUserAgent } from './core';

const IP = '203.0.113.42';

describe('scan IP pseudonymisation (G3)', () => {
	it('never returns the address itself', () => {
		const hash = hashIpWith('secret', IP)!;
		expect(hash).not.toContain(IP);
		expect(hash).toMatch(/^[0-9a-f]{64}$/);
	});

	it('is stable within a day so unique-scan counts work', () => {
		const day = new Date('2026-08-01T09:00:00Z');
		const later = new Date('2026-08-01T23:59:00Z');
		expect(hashIpWith('secret', IP, day)).toBe(hashIpWith('secret', IP, later));
	});

	// The rotation is what makes this a pseudonym rather than a stable
	// identifier: the same visitor is not correlatable across days.
	it('changes when the day rolls over', () => {
		expect(hashIpWith('secret', IP, new Date('2026-08-01T12:00:00Z'))).not.toBe(
			hashIpWith('secret', IP, new Date('2026-08-02T12:00:00Z'))
		);
	});

	// Without the secret the 2^32 IPv4 space is trivially brute-forced from a
	// database dump, which is exactly what this guards against.
	it('depends on the server secret', () => {
		const now = new Date('2026-08-01T12:00:00Z');
		expect(hashIpWith('secret-a', IP, now)).not.toBe(hashIpWith('secret-b', IP, now));
	});

	it('refuses to hash without a configured secret', () => {
		expect(hashIpWith('', IP)).toBeNull();
	});

	it('returns null for a missing address rather than hashing an empty string', () => {
		expect(hashIpWith('secret', '')).toBeNull();
	});
});

describe('truncateUserAgent', () => {
	it('caps length and passes null through', () => {
		expect(truncateUserAgent('x'.repeat(400))).toHaveLength(255);
		expect(truncateUserAgent(null)).toBeNull();
	});
});
