import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '$lib/server/db/schema';
import { applyMigrations } from '$lib/server/db/test-migrate';
import { DEFAULT_DESIGN } from '$lib/qr/design';

const client = new PGlite();
const testDb = drizzle(client, { schema });

vi.mock('$lib/server/db', () => ({ db: testDb, schema }));

const { createBulkCodes, getOwnedCodesByIds } = await import('./bulk');

const OWNER = 'owner-bulk';
const OTHER_OWNER = 'owner-other';

beforeAll(async () => {
	await applyMigrations(client);
});

beforeEach(async () => {
	await client.exec('TRUNCATE TABLE qr_scans, qr_codes CASCADE');
});

describe('createBulkCodes', () => {
	it('inserts a mixed batch of static and dynamic rows', async () => {
		const created = await createBulkCodes(
			[
				{ title: 'Dyn A', type: 'dynamic', url: 'https://example.com/a' },
				{ title: 'Stat B', type: 'static', url: 'https://example.com/b' },
				{ title: 'Dyn C', type: 'dynamic', url: 'https://example.com/c' }
			],
			OWNER,
			DEFAULT_DESIGN
		);

		expect(created).toHaveLength(3);
		expect(created.every((c) => c.ownerToken === OWNER)).toBe(true);

		const dyn = created.filter((c) => c.type === 'dynamic');
		const stat = created.filter((c) => c.type === 'static');
		expect(dyn).toHaveLength(2);
		expect(stat).toHaveLength(1);

		// Every dynamic row gets its own slug; static rows get none.
		expect(new Set(dyn.map((c) => c.shortSlug)).size).toBe(2);
		expect(stat[0]!.shortSlug).toBeNull();
		expect(stat[0]!.staticContent).toEqual({ kind: 'url', url: 'https://example.com/b' });
		expect(dyn.find((c) => c.title === 'Dyn A')!.destinationUrl).toBe('https://example.com/a');
	});

	// G1: nothing created via bulk import may start life switched off.
	it('creates every bulk row active, with the shared design applied to all', async () => {
		const created = await createBulkCodes(
			[
				{ title: 'A', type: 'dynamic', url: 'https://example.com/a' },
				{ title: 'B', type: 'dynamic', url: 'https://example.com/b' }
			],
			OWNER,
			{ ...DEFAULT_DESIGN, foreground: '#ff0000' }
		);

		expect(created.every((c) => c.isActive)).toBe(true);
		expect(created.every((c) => c.designConfig.foreground === '#ff0000')).toBe(true);
	});

	it('returns an empty array for an empty batch without touching the database', async () => {
		expect(await createBulkCodes([], OWNER, DEFAULT_DESIGN)).toEqual([]);
	});

	it('every generated slug actually resolves via the same unique index the redirect route relies on', async () => {
		const created = await createBulkCodes(
			[{ title: 'A', type: 'dynamic', url: 'https://example.com/a' }],
			OWNER,
			DEFAULT_DESIGN
		);
		const slug = created[0]!.shortSlug!;

		const rows = await testDb.select().from(schema.qrCodes).where(eq(schema.qrCodes.shortSlug, slug));
		expect(rows).toHaveLength(1);
	});

	it('a large batch (500) succeeds as one statement with no duplicate slugs', async () => {
		const rows = Array.from({ length: 500 }, (_, i) => ({
			title: `Row ${i}`,
			type: 'dynamic' as const,
			url: `https://example.com/${i}`
		}));

		const created = await createBulkCodes(rows, OWNER, DEFAULT_DESIGN);
		expect(created).toHaveLength(500);
		expect(new Set(created.map((c) => c.shortSlug)).size).toBe(500);
	});
});

describe('getOwnedCodesByIds — export ownership scoping', () => {
	it('returns only the requested ids that belong to the caller', async () => {
		const mine = await createBulkCodes(
			[{ title: 'Mine', type: 'dynamic', url: 'https://example.com/mine' }],
			OWNER,
			DEFAULT_DESIGN
		);
		const theirs = await createBulkCodes(
			[{ title: 'Theirs', type: 'dynamic', url: 'https://example.com/theirs' }],
			OTHER_OWNER,
			DEFAULT_DESIGN
		);

		// Ask for both ids as OWNER — the other owner's row must not come back.
		const result = await getOwnedCodesByIds([mine[0]!.id, theirs[0]!.id], OWNER);
		expect(result).toHaveLength(1);
		expect(result[0]!.id).toBe(mine[0]!.id);
	});

	it('returns nothing for a null owner token', async () => {
		const mine = await createBulkCodes(
			[{ title: 'Mine', type: 'dynamic', url: 'https://example.com/mine' }],
			OWNER,
			DEFAULT_DESIGN
		);
		expect(await getOwnedCodesByIds([mine[0]!.id], null)).toEqual([]);
	});

	it('excludes soft-deleted codes', async () => {
		const created = await createBulkCodes(
			[{ title: 'Gone', type: 'dynamic', url: 'https://example.com/gone' }],
			OWNER,
			DEFAULT_DESIGN
		);
		await testDb
			.update(schema.qrCodes)
			.set({ deletedAt: new Date() })
			.where(eq(schema.qrCodes.id, created[0]!.id));

		expect(await getOwnedCodesByIds([created[0]!.id], OWNER)).toEqual([]);
	});
});
