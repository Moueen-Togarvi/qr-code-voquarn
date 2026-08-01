import { customAlphabet } from 'nanoid';

/**
 * No 0/O/1/l/I. Slugs get read aloud, typed off printed material and
 * transcribed by hand, so ambiguous glyphs cost real scans.
 */
export const SLUG_ALPHABET = '23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
export const SLUG_LENGTH = 7;

const generate = customAlphabet(SLUG_ALPHABET, SLUG_LENGTH);

export function newSlug(): string {
	return generate();
}

/**
 * Slugs resolve at the site root, so anything that is (or may become) a
 * top-level route has to be unreachable as a slug. Cheaper to reserve these now
 * than to discover that /pricing belongs to a customer's flyer.
 */
export const RESERVED_SLUGS = new Set([
	'api',
	'about',
	'admin',
	'app',
	'auth',
	'billing',
	'blog',
	'contact',
	'dashboard',
	'docs',
	'features',
	'health',
	'help',
	'landing',
	'legal',
	'login',
	'logout',
	'p',
	'paused',
	'pricing',
	'privacy',
	'qr',
	'settings',
	'signup',
	'static',
	'support',
	'terms',
	'verify',
	'_app'
]);

export function isReservedSlug(slug: string): boolean {
	return RESERVED_SLUGS.has(slug.toLowerCase());
}

const SHAPE = new RegExp(`^[${SLUG_ALPHABET}]{4,32}$`);

export function isValidSlugShape(slug: string): boolean {
	return SHAPE.test(slug);
}
