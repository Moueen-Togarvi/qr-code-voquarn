/**
 * Creation is unauthenticated in Phase 1, so a single script could fill the
 * table. This is a deliberately small in-process limiter — it holds one node
 * honest, and moves to Redis/Neon when there is more than one node.
 */
interface Bucket {
	count: number;
	resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
	allowed: boolean;
	retryAfterSeconds: number;
}

export function rateLimit(key: string, limit: number, windowSeconds: number): RateLimitResult {
	const now = Date.now();
	const bucket = buckets.get(key);

	if (!bucket || bucket.resetAt <= now) {
		buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
		return { allowed: true, retryAfterSeconds: 0 };
	}

	bucket.count += 1;
	if (bucket.count > limit) {
		return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
	}
	return { allowed: true, retryAfterSeconds: 0 };
}

/** Unbounded maps leak; sweep expired buckets opportunistically. */
export function sweepRateLimits(now = Date.now()): void {
	for (const [key, bucket] of buckets) {
		if (bucket.resetAt <= now) buckets.delete(key);
	}
}
