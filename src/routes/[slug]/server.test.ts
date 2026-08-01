import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { eq } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '$lib/server/db/schema';
import { DEFAULT_DESIGN } from '$lib/qr/design';

/**
 * End-to-end coverage of the scan hot path, against a real Postgres. This is
 * the route every printed Voquarn code in the world resolves through, so the
 * G1 guarantee is asserted here at the HTTP level, not just in the service.
 */
const client = new PGlite();
const testDb = drizzle(client, { schema });

vi.mock('$lib/server/db', () => ({ db: testDb, schema }));
vi.mock('$env/static/private', () => ({ IP_HASH_SECRET: 'test-secret', DATABASE_URL: 'test' }));

const { GET } = await import('./+server');

const SLUG = 'a7bK92m';

async function insertCode(overrides: Partial<typeof schema.qrCodes.$inferInsert> = {}) {
	const [row] = await testDb
		.insert(schema.qrCodes)
		.values({
			ownerToken: 'owner',
			type: 'dynamic',
			title: 'Poster',
			shortSlug: SLUG,
			destinationUrl: 'https://example.com/landing',
			designConfig: DEFAULT_DESIGN,
			...overrides
		})
		.returning();
	return row!;
}

/** Minimal stand-in for the bits of RequestEvent this handler touches. */
function call(slug: string, headers: Record<string, string> = {}) {
	const event = {
		params: { slug },
		request: new Request(`https://voquarn.link/${slug}`, { headers }),
		getClientAddress: () => '203.0.113.9',
		setHeaders: () => {}
	};
	return (GET as unknown as (e: typeof event) => Promise<Response>)(event);
}

async function statusOf(promise: Promise<Response>) {
	// SvelteKit's redirect()/error() throw rather than return.
	try {
		const response = await promise;
		return { status: response.status, location: response.headers.get('location') };
	} catch (thrown) {
		const e = thrown as { status?: number; location?: string };
		return { status: e.status, location: e.location ?? null };
	}
}

/** Scan logging is fire-and-forget, so give the insert a tick to land. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 60));

beforeAll(async () => {
	const sql = readFileSync('drizzle/0000_init.sql', 'utf8');
	for (const statement of sql.split('--> statement-breakpoint')) {
		if (statement.trim()) await client.exec(statement);
	}
});

beforeEach(async () => {
	await client.exec('TRUNCATE TABLE qr_scans, qr_codes CASCADE');
});

describe('scan redirect', () => {
	it('302s an active code to its current destination', async () => {
		await insertCode();
		expect(await statusOf(call(SLUG))).toEqual({
			status: 302,
			location: 'https://example.com/landing'
		});
	});

	it('follows the destination after it is edited, with no change to the link', async () => {
		const code = await insertCode();
		await testDb
			.update(schema.qrCodes)
			.set({ destinationUrl: 'https://example.com/new-campaign' })
			.where(eq(schema.qrCodes.id, code.id));

		expect((await statusOf(call(SLUG))).location).toBe('https://example.com/new-campaign');
	});

	// G1: paused is a state the owner chose. It gets a real page explaining the
	// code still belongs to them — never a 404, never an error.
	it('sends a paused code to the paused page rather than failing', async () => {
		await insertCode({ isActive: false });
		expect(await statusOf(call(SLUG))).toEqual({ status: 302, location: `/paused/${SLUG}` });
	});

	it('404s a soft-deleted code without leaking the destination', async () => {
		await insertCode({ deletedAt: new Date() });
		expect((await statusOf(call(SLUG))).status).toBe(404);
	});

	it('404s an unknown slug', async () => {
		expect((await statusOf(call('zzzzzzz'))).status).toBe(404);
	});

	// Junk and traversal attempts are rejected on shape before any query runs.
	it('rejects malformed slugs without touching the database', async () => {
		for (const bad of ['..', 'a', 'has space', 'abc0def']) {
			expect((await statusOf(call(bad))).status).toBe(404);
		}
	});
});

describe('scan logging (G3)', () => {
	it('records a scan with a hashed address, never the raw one', async () => {
		const code = await insertCode();
		await statusOf(call(SLUG, { 'x-forwarded-for': '198.51.100.7, 10.0.0.1' }));
		await flush();

		const [scan] = await testDb.select().from(schema.qrScans);
		expect(scan!.qrCodeId).toBe(code.id);
		expect(scan!.ipHash).toMatch(/^[0-9a-f]{64}$/);
		expect(scan!.ipHash).not.toContain('198.51.100.7');
	});

	it('captures the country when an edge provides one, and null otherwise', async () => {
		await insertCode();
		await statusOf(call(SLUG, { 'x-vercel-ip-country': 'gb' }));
		await flush();
		expect((await testDb.select().from(schema.qrScans))[0]!.country).toBe('GB');

		await client.exec('TRUNCATE TABLE qr_scans');
		await statusOf(call(SLUG));
		await flush();
		expect((await testDb.select().from(schema.qrScans))[0]!.country).toBeNull();
	});

	it('still logs scans of a paused code', async () => {
		await insertCode({ isActive: false });
		await statusOf(call(SLUG));
		await flush();
		expect(await testDb.select().from(schema.qrScans)).toHaveLength(1);
	});

	it('logs nothing for an unknown slug', async () => {
		await statusOf(call('zzzzzzz'));
		await flush();
		expect(await testDb.select().from(schema.qrScans)).toHaveLength(0);
	});
});
