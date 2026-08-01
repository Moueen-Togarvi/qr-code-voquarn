import { eq } from 'drizzle-orm';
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
