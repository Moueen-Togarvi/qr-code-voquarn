import { describe, expect, it } from 'vitest';
import { codeData, downloadName, shortLink } from './encode';

describe('codeData', () => {
	// The whole product rests on this: a dynamic code encodes OUR link, never
	// the destination. If this ever encoded the destination, editing it later
	// would silently orphan every printed code.
	it('encodes the short link for dynamic codes, not the destination', () => {
		const data = codeData(
			{ type: 'dynamic', shortSlug: 'a7bK92m', staticContent: null },
			'https://voquarn.link'
		);
		expect(data).toBe('https://voquarn.link/a7bK92m');
	});

	it('encodes the payload itself for static codes', () => {
		const data = codeData(
			{ type: 'static', shortSlug: null, staticContent: { kind: 'url', url: 'https://a.example' } },
			'https://voquarn.link'
		);
		expect(data).toBe('https://a.example');
	});

	it('throws rather than emitting a wrong code when data is missing', () => {
		expect(() => codeData({ type: 'dynamic', shortSlug: null, staticContent: null }, 'x')).toThrow();
		expect(() => codeData({ type: 'static', shortSlug: null, staticContent: null }, 'x')).toThrow();
	});
});

describe('shortLink', () => {
	it('does not double up on slashes', () => {
		expect(shortLink('abc1234', 'https://voquarn.link/')).toBe('https://voquarn.link/abc1234');
	});
});

describe('downloadName', () => {
	it('produces a filesystem-safe name', () => {
		expect(downloadName('Autumn Campaign 2026!')).toBe('autumn-campaign-2026');
		expect(downloadName('اردو')).toBe('voquarn-qr');
		expect(downloadName('')).toBe('voquarn-qr');
	});
});
