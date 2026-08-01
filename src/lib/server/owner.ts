import { randomBytes } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/environment';

export const OWNER_COOKIE = 'voquarn_owner';
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Phase 1 ships without accounts, but "no accounts" cannot mean "no ownership":
 * an open dashboard would let any visitor repoint any dynamic code, which is
 * exactly the printed-campaign hijack the product exists to prevent.
 *
 * So each browser gets an opaque token. It carries no identity, is not a login,
 * and is never shown in the UI — it only answers "which rows may this request
 * edit". When the Auth Phase lands it claims rows by token and backfills
 * `user_id`, so nothing here gets rewritten.
 *
 * The cookie is only issued once a visitor actually creates a code, so plain
 * marketing traffic is never tagged (strictly-necessary, G3).
 */
export function getOwnerToken(cookies: Cookies): string | null {
	return cookies.get(OWNER_COOKIE) ?? null;
}

export function ensureOwnerToken(cookies: Cookies): string {
	const existing = getOwnerToken(cookies);
	if (existing) return existing;

	const token = randomBytes(32).toString('hex');
	cookies.set(OWNER_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: ONE_YEAR
	});
	return token;
}
