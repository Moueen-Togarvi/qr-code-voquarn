import { describe, expect, it } from 'vitest';
import { SLUG_ALPHABET, isReservedSlug, isValidSlugShape, newSlug } from './slug';

describe('slug generation', () => {
	it('never emits visually ambiguous characters', () => {
		for (const forbidden of ['0', 'O', '1', 'l', 'I']) {
			expect(SLUG_ALPHABET).not.toContain(forbidden);
		}
	});

	it('produces slugs that pass the shape check', () => {
		for (let i = 0; i < 200; i++) {
			expect(isValidSlugShape(newSlug())).toBe(true);
		}
	});

	it('does not repeat within a large sample', () => {
		const seen = new Set(Array.from({ length: 2000 }, newSlug));
		expect(seen.size).toBe(2000);
	});
});

describe('reserved slugs', () => {
	// If a slug could ever be "pricing", a customer's printed flyer would
	// silently take over a marketing page.
	it('blocks top-level route names, case-insensitively', () => {
		expect(isReservedSlug('pricing')).toBe(true);
		expect(isReservedSlug('API')).toBe(true);
		expect(isReservedSlug('Dashboard')).toBe(true);
	});

	it('allows ordinary slugs', () => {
		expect(isReservedSlug('a7bK92m')).toBe(false);
	});
});

describe('slug shape', () => {
	it('rejects anything outside the alphabet or length bounds', () => {
		expect(isValidSlugShape('abc')).toBe(false); // too short
		expect(isValidSlugShape('a'.repeat(33))).toBe(false); // too long
		expect(isValidSlugShape('abc-def')).toBe(false); // punctuation
		expect(isValidSlugShape('abc0def')).toBe(false); // excluded character
		expect(isValidSlugShape('../etc')).toBe(false); // traversal attempt
		expect(isValidSlugShape('abcdefg')).toBe(true);
	});
});
