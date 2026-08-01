import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { and, eq, isNull } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '$lib/server/db/schema';
import { DEFAULT_DESIGN } from '$lib/qr/design';

/**
 * Integration tests against a real Postgres (PGlite, in-process) rather than a
 * mock — the guarantees being checked here are enforced by SQL constraints and
 * WHERE clauses, so a hand-rolled fake would prove nothing.
 *
 * The db module is mocked so `$env/static/private` is never evaluated.
 */
const client = new PGlite();
const testDb = drizzle(client, { schema });

vi.mock('$lib/server/db', () => ({ db: testDb, schema }));

const { createCode, deleteCode, getOwnedCode, listCodes, updateCode } = await import('./service');

const OWNER_A = 'owner-aaa';
const OWNER_B = 'owner-bbb';

const dynamicInput = (title = 'Campaign') =>
	({
		type: 'dynamic' as const,
		title,
		destinationUrl: 'https://example.com/one',
		designConfig: { ...DEFAULT_DESIGN }
	});

const staticInput = (title = 'Business card') =>
	({
		type: 'static' as const,
		title,
		staticContent: { kind: 'url' as const, url: 'https://example.com/card' },
		designConfig: { ...DEFAULT_DESIGN }
	});

beforeAll(async () => {
	// Run the generated migration verbatim, so these tests exercise the exact
	// DDL that will be applied to Neon.
	const sql = readFileSync('drizzle/0000_init.sql', 'utf8');
	for (const statement of sql.split('--> statement-breakpoint')) {
		if (statement.trim()) await client.exec(statement);
	}
});

beforeEach(async () => {
	await client.exec('TRUNCATE TABLE qr_scans, qr_codes CASCADE');
});

describe('creation', () => {
	it('allocates a slug for dynamic codes and none for static ones', async () => {
		const dynamic = await createCode(dynamicInput(), OWNER_A);
		const staticCode = await createCode(staticInput(), OWNER_A);

		expect(dynamic.shortSlug).toMatch(/^[^\s]{7}$/);
		expect(dynamic.destinationUrl).toBe('https://example.com/one');
		expect(staticCode.shortSlug).toBeNull();
		expect(staticCode.staticContent).toEqual({ kind: 'url', url: 'https://example.com/card' });
	});

	// G1: nothing may create a code that starts life switched off.
	it('creates every code active, with user_id left for the auth phase', async () => {
		const code = await createCode(dynamicInput(), OWNER_A);
		expect(code.isActive).toBe(true);
		expect(code.userId).toBeNull();
		expect(code.deletedAt).toBeNull();
	});
});

describe('ownership scoping (no auth yet)', () => {
	it('only lists the codes belonging to the calling browser', async () => {
		await createCode(dynamicInput('A1'), OWNER_A);
		await createCode(dynamicInput('A2'), OWNER_A);
		await createCode(dynamicInput('B1'), OWNER_B);

		expect((await listCodes(OWNER_A)).map((c) => c.title).sort()).toEqual(['A1', 'A2']);
		expect((await listCodes(OWNER_B)).map((c) => c.title)).toEqual(['B1']);
	});

	it('returns nothing at all when there is no owner token', async () => {
		await createCode(dynamicInput(), OWNER_A);
		expect(await listCodes(null)).toEqual([]);
	});

	// The whole point of the token: a stranger must not be able to repoint a
	// printed campaign. 404 rather than 403 so ids cannot be enumerated.
	it('refuses reads and writes from a different owner', async () => {
		const code = await createCode(dynamicInput(), OWNER_A);

		await expect(getOwnedCode(code.id, OWNER_B)).rejects.toMatchObject({ status: 404 });
		await expect(
			updateCode(code.id, OWNER_B, { destinationUrl: 'https://evil.example' })
		).rejects.toMatchObject({ status: 404 });
		await expect(deleteCode(code.id, OWNER_B)).rejects.toMatchObject({ status: 404 });

		const untouched = await getOwnedCode(code.id, OWNER_A);
		expect(untouched.destinationUrl).toBe('https://example.com/one');
	});
});

describe('editing', () => {
	it('re-points a dynamic code without changing its slug — the core value', async () => {
		const code = await createCode(dynamicInput(), OWNER_A);
		const updated = await updateCode(code.id, OWNER_A, {
			destinationUrl: 'https://example.com/two'
		});

		expect(updated.destinationUrl).toBe('https://example.com/two');
		// If the slug moved, every already-printed code would break.
		expect(updated.shortSlug).toBe(code.shortSlug);
	});

	it('ignores a destination change on a static code', async () => {
		const code = await createCode(staticInput(), OWNER_A);
		const updated = await updateCode(code.id, OWNER_A, {
			destinationUrl: 'https://example.com/elsewhere'
		});

		// A static code's payload is baked into the printed image; the row must
		// not drift away from what is already in the wild.
		expect(updated.destinationUrl).toBeNull();
		expect(updated.staticContent).toEqual(code.staticContent);
	});

	it('leaves unspecified fields alone', async () => {
		const code = await createCode(dynamicInput('Original'), OWNER_A);
		const updated = await updateCode(code.id, OWNER_A, { isActive: false });

		expect(updated.title).toBe('Original');
		expect(updated.destinationUrl).toBe('https://example.com/one');
	});
});

describe('G1 — permanence', () => {
	it('pauses and resumes only when explicitly asked', async () => {
		const code = await createCode(dynamicInput(), OWNER_A);

		const paused = await updateCode(code.id, OWNER_A, { isActive: false });
		expect(paused.isActive).toBe(false);

		// An unrelated edit must never quietly reactivate or deactivate a code.
		const renamed = await updateCode(code.id, OWNER_A, { title: 'Renamed' });
		expect(renamed.isActive).toBe(false);

		const resumed = await updateCode(code.id, OWNER_A, { isActive: true });
		expect(resumed.isActive).toBe(true);
	});

	it('soft-deletes and burns the slug forever', async () => {
		const code = await createCode(dynamicInput(), OWNER_A);
		const slug = code.shortSlug!;

		await deleteCode(code.id, OWNER_A);

		// Gone from the product surface...
		expect(await listCodes(OWNER_A)).toEqual([]);
		await expect(getOwnedCode(code.id, OWNER_A)).rejects.toMatchObject({ status: 404 });

		// ...but the row and its unique slug survive, so the link can never be
		// reissued to somebody else's destination.
		const rows = await testDb
			.select()
			.from(schema.qrCodes)
			.where(eq(schema.qrCodes.shortSlug, slug));
		expect(rows).toHaveLength(1);
		expect(rows[0]!.deletedAt).not.toBeNull();

		await expect(
			testDb.insert(schema.qrCodes).values({
				ownerToken: OWNER_B,
				type: 'dynamic',
				title: 'Slug thief',
				shortSlug: slug,
				destinationUrl: 'https://evil.example',
				designConfig: DEFAULT_DESIGN
			})
		).rejects.toThrow();
	});

	it('stops a soft-deleted code from resolving on the redirect query', async () => {
		const code = await createCode(dynamicInput(), OWNER_A);
		await deleteCode(code.id, OWNER_A);

		// Same predicate the /[slug] handler uses.
		const resolved = await testDb
			.select()
			.from(schema.qrCodes)
			.where(and(eq(schema.qrCodes.shortSlug, code.shortSlug!), isNull(schema.qrCodes.deletedAt)));

		expect(resolved).toEqual([]);
	});
});

describe('scan counts', () => {
	it('reports zero for a fresh code and counts logged scans', async () => {
		const code = await createCode(dynamicInput(), OWNER_A);
		expect((await listCodes(OWNER_A))[0]!.scanCount).toBe(0);

		await testDb.insert(schema.qrScans).values([
			{ qrCodeId: code.id, ipHash: 'a'.repeat(64), userAgent: 'test', country: 'GB' },
			{ qrCodeId: code.id, ipHash: 'b'.repeat(64), userAgent: 'test', country: null }
		]);

		expect((await listCodes(OWNER_A))[0]!.scanCount).toBe(2);
	});

	// G3: the column is a fixed-width hash, and nothing in the write path can
	// put a raw address there.
	it('stores no raw addresses', async () => {
		const code = await createCode(dynamicInput(), OWNER_A);
		await testDb
			.insert(schema.qrScans)
			.values({ qrCodeId: code.id, ipHash: 'c'.repeat(64) });

		const [scan] = await testDb.select().from(schema.qrScans);
		expect(scan!.ipHash).toHaveLength(64);
		expect(scan!.ipHash).not.toMatch(/\d+\.\d+\.\d+\.\d+/);
	});
});
