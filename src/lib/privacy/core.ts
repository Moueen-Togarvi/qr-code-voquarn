import { createHmac } from 'node:crypto';

/**
 * G3. The build plan says "IP hashing", but a bare hash of an IPv4 address is
 * not anonymisation: the whole address space is 2^32, so the complete rainbow
 * table builds in seconds on a laptop. Under GDPR that is still personal data.
 *
 * Two things make it a real pseudonym:
 *   1. HMAC with a server-side secret that never leaves the environment, so an
 *      attacker holding a database dump cannot brute-force the input.
 *   2. A daily key rotation, so the same visitor is only correlatable within a
 *      24h window — enough for "unique scans today", useless for tracking.
 *
 * Kept env-free so it can be tested directly.
 */
export function hashIpWith(secret: string, ip: string, now = new Date()): string | null {
	if (!ip || !secret) return null;
	const day = now.toISOString().slice(0, 10);
	return createHmac('sha256', `${secret}:${day}`).update(ip).digest('hex');
}

/** User agents are long and noisy; we only need coarse client attribution. */
export function truncateUserAgent(ua: string | null): string | null {
	if (!ua) return null;
	return ua.slice(0, 255);
}
