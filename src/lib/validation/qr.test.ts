import { describe, expect, it } from 'vitest';
import { isSafeDestination } from './qr';

describe('destination URL safety', () => {
	it('accepts ordinary http and https URLs', () => {
		expect(isSafeDestination('https://voquarn.com')).toBe(true);
		expect(isSafeDestination('http://example.co.uk/a/b?c=d#e')).toBe(true);
	});

	// A dynamic code is a redirector we host. Any non-http scheme would turn it
	// into a delivery vehicle for someone else's payload.
	it('rejects non-http schemes', () => {
		expect(isSafeDestination('javascript:alert(1)')).toBe(false);
		expect(isSafeDestination('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
		expect(isSafeDestination('file:///etc/passwd')).toBe(false);
		expect(isSafeDestination('ftp://example.com')).toBe(false);
	});

	it('rejects credentials embedded in the authority', () => {
		expect(isSafeDestination('https://apple.com@evil.example')).toBe(false);
	});

	it('rejects values that are not absolute URLs', () => {
		expect(isSafeDestination('example.com')).toBe(false);
		expect(isSafeDestination('/relative/path')).toBe(false);
		expect(isSafeDestination('')).toBe(false);
	});
});
