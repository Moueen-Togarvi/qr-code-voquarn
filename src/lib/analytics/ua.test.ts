import { describe, expect, it } from 'vitest';
import { parseUserAgent } from './ua';

const MOBILE =
	'Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Mobile Safari/537.36';
const TABLET =
	'Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1';
const DESKTOP =
	'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

describe('parseUserAgent', () => {
	it('classifies a phone as mobile', () => {
		expect(parseUserAgent(MOBILE)).toEqual({
			deviceType: 'mobile',
			os: 'Android',
			browser: 'Mobile Chrome'
		});
	});

	it('classifies an iPad as tablet', () => {
		const result = parseUserAgent(TABLET);
		expect(result.deviceType).toBe('tablet');
		expect(result.os).toBe('iOS');
	});

	// The parser only sets device.type for mobile/tablet/etc — desktop is
	// what's left once those are ruled out, not a direct field.
	it('classifies an ordinary browser as desktop', () => {
		expect(parseUserAgent(DESKTOP)).toEqual({
			deviceType: 'desktop',
			os: 'Windows',
			browser: 'Chrome'
		});
	});

	// A string the parser can't recognise at all (bot, curl, garbage) must not
	// be silently miscounted as a real desktop visit.
	it('falls back to "other" for unparseable or missing user agents', () => {
		expect(parseUserAgent(null)).toEqual({ deviceType: 'other', os: null, browser: null });
		expect(parseUserAgent('')).toEqual({ deviceType: 'other', os: null, browser: null });
		expect(parseUserAgent('curl/8.4.0').deviceType).toBe('other');
	});

	it('caps os/browser length for the varchar(40) columns', () => {
		const longUa = `Mozilla/5.0 (${'X'.repeat(200)}) Chrome/120.0`;
		const result = parseUserAgent(longUa);
		if (result.os) expect(result.os.length).toBeLessThanOrEqual(40);
		if (result.browser) expect(result.browser.length).toBeLessThanOrEqual(40);
	});
});
