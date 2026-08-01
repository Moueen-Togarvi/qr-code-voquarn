import { IP_HASH_SECRET } from '$env/static/private';
import { hashIpWith } from '$lib/privacy/core';

export { truncateUserAgent } from '$lib/privacy/core';

/** Env-bound wrapper; the hashing itself lives in `$lib/privacy/core`. */
export function hashIp(ip: string, now = new Date()): string | null {
	return hashIpWith(IP_HASH_SECRET, ip, now);
}

/**
 * Trust order matters: only read forwarding headers, and only the first hop,
 * because everything after it is attacker-controlled.
 */
export function clientIp(request: Request, fallback: string | null): string | null {
	const forwarded = request.headers.get('x-forwarded-for');
	if (forwarded) return forwarded.split(',')[0]!.trim();
	return request.headers.get('x-real-ip') ?? fallback;
}

/** Vercel/Cloudflare edge geo headers; null elsewhere — country stays nullable. */
export function clientCountry(request: Request): string | null {
	const raw =
		request.headers.get('x-vercel-ip-country') ?? request.headers.get('cf-ipcountry') ?? null;
	if (!raw || raw.length !== 2) return null;
	return raw.toUpperCase();
}
