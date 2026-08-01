import { UAParser } from 'ua-parser-js';

/**
 * Source of truth for the device-type set. `schema.ts` builds its pgEnum from
 * this constant (not the other way around) — this module has to stay free of
 * any `$lib/server` import so it can be shared with client-side code (e.g. a
 * device-type label in a chart legend) without SvelteKit's server-only
 * boundary rejecting the bundle.
 */
export const DEVICE_TYPES = ['mobile', 'tablet', 'desktop', 'other'] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];

export interface ParsedUserAgent {
	deviceType: DeviceType;
	os: string | null;
	browser: string | null;
}

const MAX_LENGTH = 40;

function clip(value: string | undefined): string | null {
	if (!value) return null;
	return value.length > MAX_LENGTH ? value.slice(0, MAX_LENGTH) : value;
}

/**
 * `ua-parser-js` only sets `device.type` for mobile/tablet/etc — a normal
 * desktop browser comes back with `device: {}`. So "desktop" isn't a direct
 * read, it's what's left once mobile/tablet are ruled out; and only if the
 * parser recognised the string at all (a bot, a curl request, or "" all
 * resolve to no browser/os, which is 'other', not a false "desktop").
 */
export function parseUserAgent(userAgent: string | null): ParsedUserAgent {
	if (!userAgent) return { deviceType: 'other', os: null, browser: null };

	const result = new UAParser(userAgent).getResult();
	const os = clip(result.os.name);
	const browser = clip(result.browser.name);

	let deviceType: DeviceType;
	if (result.device.type === 'mobile') deviceType = 'mobile';
	else if (result.device.type === 'tablet') deviceType = 'tablet';
	else if (os || browser) deviceType = 'desktop';
	else deviceType = 'other';

	return { deviceType, os, browser };
}
