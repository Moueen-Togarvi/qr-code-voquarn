import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { landingPages } from '$lib/server/db/schema';
import { newSlug } from '$lib/qr/slug';

/**
 * Reuses the same alphabet/shape as QR short slugs (`$lib/qr/slug.ts`) — no
 * reason to invent a second one — but checks uniqueness against
 * `landing_pages.slug` specifically. No reserved-word list: unlike a QR
 * short slug, this resolves under `/p/[slug]`, not the site root, so it can
 * never collide with a real route.
 */
export async function generateUniqueLandingSlug(maxAttempts = 8): Promise<string> {
	for (let attempt = 0; attempt < maxAttempts; attempt++) {
		const slug = newSlug();

		const existing = await db
			.select({ id: landingPages.id })
			.from(landingPages)
			.where(eq(landingPages.slug, slug))
			.limit(1);

		if (existing.length === 0) return slug;
	}
	throw new Error('Could not allocate a unique landing page slug');
}
