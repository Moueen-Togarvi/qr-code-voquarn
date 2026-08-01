import { eq, inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { qrCodes } from '$lib/server/db/schema';
import { isReservedSlug, newSlug } from '$lib/qr/slug';

/**
 * Slugs are permanent (G1) and never recycled — a soft-deleted row keeps its
 * unique index entry, so the database itself guarantees that a printed code can
 * never start resolving to somebody else's destination.
 */
export async function generateUniqueSlug(maxAttempts = 8): Promise<string> {
	for (let attempt = 0; attempt < maxAttempts; attempt++) {
		const slug = newSlug();
		if (isReservedSlug(slug)) continue;

		const existing = await db
			.select({ id: qrCodes.id })
			.from(qrCodes)
			.where(eq(qrCodes.shortSlug, slug))
			.limit(1);

		if (existing.length === 0) return slug;
	}
	throw new Error('Could not allocate a unique slug');
}

/**
 * Bulk QR needs up to hundreds of slugs at once. Generating them one at a time
 * via `generateUniqueSlug()` would be one DB round trip per row; this instead
 * over-generates candidates, checks the whole batch against the database in a
 * single query, and only falls back to per-row retries for the rare collision
 * (against existing rows, or a birthday-paradox clash within the batch
 * itself — negligible at this alphabet's entropy, but checked regardless,
 * because correctness here matters more than the extra few candidates cost).
 */
export async function generateUniqueSlugs(count: number, maxRounds = 5): Promise<string[]> {
	const unique = new Set<string>();

	for (let round = 0; round < maxRounds && unique.size < count; round++) {
		const needed = count - unique.size;
		const candidates = new Set<string>();
		while (candidates.size < needed + Math.ceil(needed * 0.2)) {
			const slug = newSlug();
			if (!isReservedSlug(slug)) candidates.add(slug);
		}

		const candidateList = [...candidates];
		const taken = await db
			.select({ shortSlug: qrCodes.shortSlug })
			.from(qrCodes)
			.where(inArray(qrCodes.shortSlug, candidateList));
		const takenSet = new Set(taken.map((r) => r.shortSlug));

		for (const slug of candidateList) {
			if (unique.size >= count) break;
			if (!takenSet.has(slug)) unique.add(slug);
		}
	}

	if (unique.size < count) throw new Error('Could not allocate enough unique slugs');
	return [...unique].slice(0, count);
}
