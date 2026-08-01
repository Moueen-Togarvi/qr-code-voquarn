import { and, asc, count, desc, eq, inArray, isNull } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { landingBlocks, landingPages, type LandingBlock, type LandingPage } from '$lib/server/db/schema';
import { generateUniqueLandingSlug } from './slug';
import type { CreateLandingPageInput, ReplaceBlocksInput, UpdateLandingPageInput } from '$lib/validation/landing';
import type { LandingTheme } from '$lib/landing/theme';
import type { BlockContent } from '$lib/landing/block';

export interface LandingPageWithBlockCount extends LandingPage {
	blockCount: number;
}

const alive = isNull(landingPages.deletedAt);

export async function listPages(ownerToken: string | null): Promise<LandingPageWithBlockCount[]> {
	if (!ownerToken) return [];

	const rows = await db
		.select({ page: landingPages, blockCount: count(landingBlocks.id) })
		.from(landingPages)
		.leftJoin(landingBlocks, eq(landingBlocks.pageId, landingPages.id))
		.where(and(eq(landingPages.ownerToken, ownerToken), alive))
		.groupBy(landingPages.id)
		.orderBy(desc(landingPages.createdAt));

	return rows.map((r) => ({ ...r.page, blockCount: Number(r.blockCount) }));
}

/** Same 404-not-403 posture as `$lib/server/qr/service.ts`'s `getOwnedCode` — a wrong owner learns nothing about whether the id exists. */
export async function getOwnedPage(id: string, ownerToken: string | null): Promise<LandingPage> {
	if (!ownerToken) error(404, 'Not found');

	const [row] = await db
		.select()
		.from(landingPages)
		.where(and(eq(landingPages.id, id), eq(landingPages.ownerToken, ownerToken), alive))
		.limit(1);

	if (!row) error(404, 'Not found');
	return row;
}

export async function getOwnedPageWithBlocks(
	id: string,
	ownerToken: string | null
): Promise<{ page: LandingPage; blocks: LandingBlock[] }> {
	const page = await getOwnedPage(id, ownerToken);
	const blocks = await db
		.select()
		.from(landingBlocks)
		.where(eq(landingBlocks.pageId, page.id))
		.orderBy(asc(landingBlocks.sortOrder));
	return { page, blocks };
}

/**
 * The public route (`/p/[slug]`) — no ownership check by design, but it must
 * only ever return a page the owner has explicitly published, and never a
 * soft-deleted one. Unpublished/deleted pages 404 here exactly like an
 * unknown slug does, so a URL can't be used to distinguish "draft" from
 * "never existed".
 */
export async function getPublishedPageBySlug(
	slug: string
): Promise<{ page: LandingPage; blocks: LandingBlock[] } | null> {
	const [page] = await db
		.select()
		.from(landingPages)
		.where(and(eq(landingPages.slug, slug), eq(landingPages.isPublished, true), alive))
		.limit(1);

	if (!page) return null;

	const blocks = await db
		.select()
		.from(landingBlocks)
		.where(eq(landingBlocks.pageId, page.id))
		.orderBy(asc(landingBlocks.sortOrder));

	return { page, blocks };
}

export async function createPage(input: CreateLandingPageInput, ownerToken: string): Promise<LandingPage> {
	const [row] = await db
		.insert(landingPages)
		.values({
			ownerToken,
			title: input.title,
			slug: await generateUniqueLandingSlug(),
			themeConfig: input.themeConfig as LandingTheme,
			qrCodeId: input.qrCodeId ?? null
		})
		.returning();
	return row!;
}

export async function updatePage(
	id: string,
	ownerToken: string | null,
	patch: UpdateLandingPageInput
): Promise<LandingPage> {
	const existing = await getOwnedPage(id, ownerToken);

	const [row] = await db
		.update(landingPages)
		.set({
			title: patch.title ?? existing.title,
			themeConfig: (patch.themeConfig as LandingTheme) ?? existing.themeConfig,
			isPublished: patch.isPublished ?? existing.isPublished,
			updatedAt: new Date()
		})
		.where(eq(landingPages.id, existing.id))
		.returning();

	return row!;
}

/**
 * Soft delete, same reasoning as `qr_codes`: a dynamic code's destination may
 * still point at this page's `/p/[slug]` URL, so the slug must never be
 * reissued to a different page. The public route already treats a
 * soft-deleted page as 404, same as unpublished.
 */
export async function deletePage(id: string, ownerToken: string | null): Promise<void> {
	const existing = await getOwnedPage(id, ownerToken);
	await db
		.update(landingPages)
		.set({ deletedAt: new Date(), updatedAt: new Date() })
		.where(eq(landingPages.id, existing.id));
}

/**
 * The builder saves the whole ordered block list at once rather than diffing
 * individual inserts/updates/deletes. `db.transaction()` isn't available on
 * the neon-http driver, so this can't be a true all-or-nothing transaction —
 * instead it inserts the new blocks *before* deleting the old ones. If the
 * insert fails, the page still shows its old (correct) content; the only
 * failure mode is the much milder "old delete didn't run", which briefly
 * doubles up content rather than ever leaving a public page blank.
 */
export async function replaceBlocks(
	pageId: string,
	ownerToken: string | null,
	blocks: ReplaceBlocksInput
): Promise<LandingBlock[]> {
	const page = await getOwnedPage(pageId, ownerToken);

	const previous = await db
		.select({ id: landingBlocks.id })
		.from(landingBlocks)
		.where(eq(landingBlocks.pageId, page.id));

	const inserted =
		blocks.length > 0
			? await db
					.insert(landingBlocks)
					.values(
						blocks.map((b) => ({
							pageId: page.id,
							type: b.type,
							content: b.content as BlockContent,
							sortOrder: b.sortOrder
						}))
					)
					.returning()
			: [];

	if (previous.length > 0) {
		// Only the rows that existed *before* this save — never touches the
		// ones just inserted above.
		await db.delete(landingBlocks).where(inArray(landingBlocks.id, previous.map((p) => p.id)));
	}

	await db.update(landingPages).set({ updatedAt: new Date() }).where(eq(landingPages.id, page.id));

	return inserted;
}
