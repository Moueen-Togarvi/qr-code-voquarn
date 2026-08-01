import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '$lib/server/db/schema';
import { applyMigrations } from '$lib/server/db/test-migrate';
import { DEFAULT_DESIGN } from '$lib/qr/design';

const client = new PGlite();
const testDb = drizzle(client, { schema });

vi.mock('$lib/server/db', () => ({ db: testDb, schema }));

const { generateUniqueSlugs } = await import('./slug');

beforeAll(async () => {
	await applyMigrations(client);
});

beforeEach(async () => {
	await client.exec('TRUNCATE TABLE qr_scans, qr_codes CASCADE');
});

async function occupySlug(slug: string) {
	await testDb.insert(schema.qrCodes).values({
		ownerToken: 'owner',
		type: 'dynamic',
		title: 'x',
		shortSlug: slug,
		destinationUrl: 'https://example.com',
		designConfig: DEFAULT_DESIGN
	});
}

describe('generateUniqueSlugs', () => {
	it('returns exactly the requested count, all unique', async () => {
		const slugs = await generateUniqueSlugs(50);
		expect(slugs).toHaveLength(50);
		expect(new Set(slugs).size).toBe(50);
	});

	it('never returns a slug already taken in the database', async () => {
		await occupySlug('taken01');
		await occupySlug('taken02');

		const slugs = await generateUniqueSlugs(100);
		expect(slugs).not.toContain('taken01');
		expect(slugs).not.toContain('taken02');
		expect(new Set(slugs).size).toBe(100);
	});

	it('works for a single-row batch', async () => {
		const slugs = await generateUniqueSlugs(1);
		expect(slugs).toHaveLength(1);
	});

	// Real usage: bulk QR up to the plan's stated background-job threshold.
	it('handles a large batch (500) without duplicates or DB collisions', async () => {
		for (let i = 0; i < 20; i++) await occupySlug(`preexist${i}`);

		const slugs = await generateUniqueSlugs(500);
		expect(slugs).toHaveLength(500);
		expect(new Set(slugs).size).toBe(500);
	});
});
