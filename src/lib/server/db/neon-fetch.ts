/**
 * Retry wrapper for `neonConfig.fetchFunction`.
 *
 * `@neondatabase/serverless` runs every query as one `fetch()` call, and a
 * failure surfaces from the driver as a bare `TypeError: fetch failed` with no
 * further detail — the real cause (stale keep-alive socket, a broken IPv6
 * route, a DNS hiccup) is buried in `err.cause` and Neon's own error class
 * drops it. Two things happen here:
 *
 *   1. Retry, with backoff, but only that specific TypeError. A real SQL or
 *      auth error from Neon still comes back as a normal `Response` and is
 *      never touched.
 *   2. Log every retry and the final failure's full cause chain, so a
 *      recurring problem is visible in the server log instead of just
 *      "fetch failed" over and over.
 *
 * A registered `fetchFunction` is the driver's documented hook for the actual
 * network call, so this covers every query the app makes without touching
 * call sites.
 */
const MAX_ATTEMPTS = 5;
const BASE_DELAY_MS = 200;

function isTransientFetchFailure(err: unknown): boolean {
	return err instanceof TypeError && /fetch failed/i.test(err.message);
}

function causeChain(err: unknown): string {
	const parts: string[] = [];
	let current = err;
	for (let depth = 0; current && depth < 5; depth++) {
		if (current instanceof Error) {
			const code = (current as NodeJS.ErrnoException).code;
			parts.push(code ? `${current.message} (${code})` : current.message);
			current = current.cause;
		} else {
			break;
		}
	}
	return parts.join(' ← caused by: ') || String(err);
}

function delay(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

export const retryingFetch: typeof fetch = async (input, init) => {
	let lastError: unknown;

	for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
		try {
			return await fetch(input, init);
		} catch (err) {
			if (!isTransientFetchFailure(err)) throw err;
			lastError = err;

			if (attempt === MAX_ATTEMPTS) {
				console.error(
					`[db] gave up after ${MAX_ATTEMPTS} attempts reaching Neon: ${causeChain(err)}`
				);
				throw err;
			}

			console.warn(`[db] fetch to Neon failed (attempt ${attempt}/${MAX_ATTEMPTS}), retrying: ${causeChain(err)}`);
			await delay(BASE_DELAY_MS * attempt);
		}
	}

	// Unreachable — the loop above always returns or throws — but keeps the
	// return type honest for TypeScript.
	throw lastError;
};
