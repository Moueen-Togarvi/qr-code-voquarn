import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '$lib/server/db/schema';
import { applyMigrations } from '$lib/server/db/test-migrate';
import { DEFAULT_THEME } from '$lib/landing/theme';

const client = new PGlite();
const testDb = drizzle(client, { schema });

vi.mock('$lib/server/db', () => ({ db: testDb, schema }));

const {
	createPage,
	deletePage,
	getOwnedPage,
	getOwnedPageWithBlocks,
	getPublishedPageBySlug,
	listPages,
	replaceBlocks,
	updatePage
} = await import('./service');

const OWNER_A = 'owner-aaa';
const OWNER_B = 'owner-bbb';

beforeAll(async () => {
	await applyMigrations(client);
});

beforeEach(async () => {
	await client.exec('TRUNCATE TABLE landing_blocks, landing_pages, qr_scans, qr_codes CASCADE');
});

const headingBlock = (text: string, sortOrder = 0) => ({
	type: 'heading' as const,
	content: { type: 'heading' as const, text, level: 'h2' as const },
	sortOrder
});

describe('ownership scoping — the critical boundary', () => {
	it('only lists the calling owner\'s pages', async () => {
		await createPage({ title: 'A1', themeConfig: DEFAULT_THEME }, OWNER_A);
		await createPage({ title: 'A2', themeConfig: DEFAULT_THEME }, OWNER_A);
		await createPage({ title: 'B1', themeConfig: DEFAULT_THEME }, OWNER_B);

		expect((await listPages(OWNER_A)).map((p) => p.title).sort()).toEqual(['A1', 'A2']);
		expect((await listPages(OWNER_B)).map((p) => p.title)).toEqual(['B1']);
	});

	it('returns nothing for a null owner token', async () => {
		await createPage({ title: 'A', themeConfig: DEFAULT_THEME }, OWNER_A);
		expect(await listPages(null)).toEqual([]);
	});

	it('404s reads and writes from a different owner', async () => {
		const page = await createPage({ title: 'Mine', themeConfig: DEFAULT_THEME }, OWNER_A);

		await expect(getOwnedPage(page.id, OWNER_B)).rejects.toMatchObject({ status: 404 });
		await expect(updatePage(page.id, OWNER_B, { title: 'Stolen' })).rejects.toMatchObject({ status: 404 });
		await expect(deletePage(page.id, OWNER_B)).rejects.toMatchObject({ status: 404 });
		await expect(replaceBlocks(page.id, OWNER_B, [headingBlock('hi')])).rejects.toMatchObject({
			status: 404
		});

		const untouched = await getOwnedPage(page.id, OWNER_A);
		expect(untouched.title).toBe('Mine');
	});
});

describe('publishing / public visibility', () => {
	it('is invisible at the public route until explicitly published', async () => {
		const page = await createPage({ title: 'Draft', themeConfig: DEFAULT_THEME }, OWNER_A);
		expect(await getPublishedPageBySlug(page.slug)).toBeNull();

		await updatePage(page.id, OWNER_A, { isPublished: true });
		const published = await getPublishedPageBySlug(page.slug);
		expect(published?.page.title).toBe('Draft');
	});

	it('goes back to invisible if un-published', async () => {
		const page = await createPage({ title: 'X', themeConfig: DEFAULT_THEME }, OWNER_A);
		await updatePage(page.id, OWNER_A, { isPublished: true });
		await updatePage(page.id, OWNER_A, { isPublished: false });
		expect(await getPublishedPageBySlug(page.slug)).toBeNull();
	});

	it('a soft-deleted page 404s for the owner and disappears from the public route, even if published', async () => {
		const page = await createPage({ title: 'X', themeConfig: DEFAULT_THEME }, OWNER_A);
		await updatePage(page.id, OWNER_A, { isPublished: true });
		await deletePage(page.id, OWNER_A);

		expect(await getPublishedPageBySlug(page.slug)).toBeNull();
		await expect(getOwnedPage(page.id, OWNER_A)).rejects.toMatchObject({ status: 404 });
	});

	it('never reuses a deleted page\'s slug for a new page', async () => {
		const page = await createPage({ title: 'X', themeConfig: DEFAULT_THEME }, OWNER_A);
		const slug = page.slug;
		await deletePage(page.id, OWNER_A);

		const rows = await testDb.select().from(schema.landingPages).where(eq(schema.landingPages.slug, slug));
		expect(rows).toHaveLength(1);
		expect(rows[0]!.deletedAt).not.toBeNull();
	});
});

describe('replaceBlocks', () => {
	it('stores blocks in the given order and returns them', async () => {
		const page = await createPage({ title: 'X', themeConfig: DEFAULT_THEME }, OWNER_A);
		const inserted = await replaceBlocks(page.id, OWNER_A, [
			headingBlock('First', 0),
			headingBlock('Second', 1)
		]);

		expect(inserted).toHaveLength(2);
		const { blocks } = await getOwnedPageWithBlocks(page.id, OWNER_A);
		expect(blocks.map((b) => (b.content as { text: string }).text)).toEqual(['First', 'Second']);
	});

	it('a second save fully replaces the first — no leftover rows from the old set', async () => {
		const page = await createPage({ title: 'X', themeConfig: DEFAULT_THEME }, OWNER_A);
		await replaceBlocks(page.id, OWNER_A, [headingBlock('Old A', 0), headingBlock('Old B', 1)]);
		await replaceBlocks(page.id, OWNER_A, [headingBlock('New', 0)]);

		const { blocks } = await getOwnedPageWithBlocks(page.id, OWNER_A);
		expect(blocks).toHaveLength(1);
		expect((blocks[0]!.content as { text: string }).text).toBe('New');
	});

	it('replacing with an empty list clears all blocks', async () => {
		const page = await createPage({ title: 'X', themeConfig: DEFAULT_THEME }, OWNER_A);
		await replaceBlocks(page.id, OWNER_A, [headingBlock('Gone', 0)]);
		await replaceBlocks(page.id, OWNER_A, []);

		const { blocks } = await getOwnedPageWithBlocks(page.id, OWNER_A);
		expect(blocks).toEqual([]);
	});

	it('only replaces blocks belonging to the given page, not another page\'s blocks', async () => {
		const pageA = await createPage({ title: 'A', themeConfig: DEFAULT_THEME }, OWNER_A);
		const pageB = await createPage({ title: 'B', themeConfig: DEFAULT_THEME }, OWNER_A);
		await replaceBlocks(pageA.id, OWNER_A, [headingBlock('A content', 0)]);
		await replaceBlocks(pageB.id, OWNER_A, [headingBlock('B content', 0)]);

		await replaceBlocks(pageA.id, OWNER_A, [headingBlock('A updated', 0)]);

		const { blocks: blocksB } = await getOwnedPageWithBlocks(pageB.id, OWNER_A);
		expect((blocksB[0]!.content as { text: string }).text).toBe('B content');
	});
});

describe('createPage', () => {
	it('creates unpublished by default, with a unique slug', async () => {
		const a = await createPage({ title: 'A', themeConfig: DEFAULT_THEME }, OWNER_A);
		const b = await createPage({ title: 'B', themeConfig: DEFAULT_THEME }, OWNER_A);

		expect(a.isPublished).toBe(false);
		expect(a.slug).not.toBe(b.slug);
		expect(a.deletedAt).toBeNull();
	});
});
