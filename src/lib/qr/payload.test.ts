import { describe, expect, it } from 'vitest';
import { encodeStaticContent } from './payload';

describe('WiFi payloads', () => {
	it('encodes a WPA network', () => {
		expect(
			encodeStaticContent({
				kind: 'wifi',
				ssid: 'Voquarn HQ',
				password: 'hunter2',
				encryption: 'WPA',
				hidden: false
			})
		).toBe('WIFI:T:WPA;S:Voquarn HQ;P:hunter2;;');
	});

	// A password containing `;` would otherwise terminate the field early and
	// join the wrong network — the classic WIFI-payload bug.
	it('escapes the reserved characters in SSID and password', () => {
		expect(
			encodeStaticContent({
				kind: 'wifi',
				ssid: 'Cafe;Bar',
				password: 'a:b,c\\d"e',
				encryption: 'WPA',
				hidden: false
			})
		).toBe('WIFI:T:WPA;S:Cafe\\;Bar;P:a\\:b\\,c\\\\d\\"e;;');
	});

	it('omits the password field entirely for an open network', () => {
		const encoded = encodeStaticContent({
			kind: 'wifi',
			ssid: 'Free WiFi',
			password: 'ignored',
			encryption: 'nopass',
			hidden: false
		});
		expect(encoded).toBe('WIFI:T:nopass;S:Free WiFi;;');
		expect(encoded).not.toContain('P:');
	});

	it('marks hidden networks', () => {
		expect(
			encodeStaticContent({
				kind: 'wifi',
				ssid: 'Secret',
				password: 'pw',
				encryption: 'WPA',
				hidden: true
			})
		).toContain(';H:true;');
	});
});

describe('vCard payloads', () => {
	it('emits a valid vCard 3.0 with only the supplied fields', () => {
		const encoded = encodeStaticContent({
			kind: 'vcard',
			firstName: 'Moueen',
			lastName: 'Togarvi',
			organization: 'Voquarn',
			email: 'hello@voquarn.com'
		});

		expect(encoded.startsWith('BEGIN:VCARD\nVERSION:3.0')).toBe(true);
		expect(encoded).toContain('N:Togarvi;Moueen;;;');
		expect(encoded).toContain('FN:Moueen Togarvi');
		expect(encoded).toContain('ORG:Voquarn');
		expect(encoded).toContain('EMAIL;TYPE=INTERNET:hello@voquarn.com');
		expect(encoded).not.toContain('TEL');
		expect(encoded.endsWith('END:VCARD')).toBe(true);
	});

	it('escapes separators inside values', () => {
		const encoded = encodeStaticContent({
			kind: 'vcard',
			firstName: 'A;B',
			lastName: 'C,D',
			organization: 'Back\\Slash'
		});
		expect(encoded).toContain('N:C\\,D;A\\;B;;;');
		expect(encoded).toContain('ORG:Back\\\\Slash');
	});

	it('does not leave a trailing space in FN when there is no last name', () => {
		const encoded = encodeStaticContent({ kind: 'vcard', firstName: 'Ada', lastName: '' });
		expect(encoded).toContain('FN:Ada\n');
	});
});

describe('simple payloads', () => {
	it('passes URLs and text through untouched', () => {
		expect(encodeStaticContent({ kind: 'url', url: 'https://voquarn.com/a?b=c' })).toBe(
			'https://voquarn.com/a?b=c'
		);
		expect(encodeStaticContent({ kind: 'text', text: 'hello; world' })).toBe('hello; world');
	});
});
