import { describe, expect, it } from 'vitest';
import { buildQrZipArchive } from './zip';
import { DEFAULT_DESIGN } from '$lib/qr/design';
import type { QrCode } from '$lib/server/db/schema';

function fakeCode(overrides: Partial<QrCode>): QrCode {
	return {
		id: crypto.randomUUID(),
		userId: null,
		ownerToken: 'owner',
		type: 'dynamic',
		title: 'Untitled',
		shortSlug: null,
		destinationUrl: null,
		staticContent: null,
		designConfig: DEFAULT_DESIGN,
		isActive: true,
		deletedAt: null,
		createdAt: new Date(),
		updatedAt: new Date(),
		...overrides
	};
}

function collect(archive: NodeJS.ReadableStream): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		const chunks: Buffer[] = [];
		archive.on('data', (c) => chunks.push(c));
		archive.on('end', () => resolve(Buffer.concat(chunks)));
		archive.on('error', reject);
	});
}

describe('buildQrZipArchive', () => {
	it('produces a valid, non-empty zip for a batch of codes', async () => {
		const codes = [
			fakeCode({ title: 'Autumn flyer', type: 'dynamic', shortSlug: 'abc1234' }),
			fakeCode({ title: 'Business card', type: 'static', staticContent: { kind: 'url', url: 'https://example.com' } })
		];

		const archive = buildQrZipArchive(codes, 'svg', 'https://voquarn.link');
		const buf = await collect(archive);

		expect(buf.length).toBeGreaterThan(0);
		expect(buf.subarray(0, 2).toString()).toBe('PK'); // zip file signature
	});

	// Two rows can legitimately share a title (e.g. bulk import with
	// duplicate names) — the zip must not silently drop one entry.
	it('de-duplicates filenames instead of overwriting entries', async () => {
		const codes = [
			fakeCode({ title: 'Same Name', type: 'dynamic', shortSlug: 'aaaa111' }),
			fakeCode({ title: 'Same Name', type: 'dynamic', shortSlug: 'bbbb222' })
		];

		const archive = buildQrZipArchive(codes, 'svg', 'https://voquarn.link');
		const entryNames: string[] = [];
		archive.on('entry', (entry: { name: string }) => entryNames.push(entry.name));
		await collect(archive);

		expect(entryNames).toHaveLength(2);
		expect(new Set(entryNames).size).toBe(2);
	});

	it('skips a code with no encodable content rather than failing the whole batch', async () => {
		const codes = [
			fakeCode({ title: 'Broken dynamic', type: 'dynamic', shortSlug: null, destinationUrl: null }),
			fakeCode({ title: 'Fine', type: 'dynamic', shortSlug: 'okok111' })
		];

		const archive = buildQrZipArchive(codes, 'svg', 'https://voquarn.link');
		const entryNames: string[] = [];
		archive.on('entry', (entry: { name: string }) => entryNames.push(entry.name));
		await collect(archive);

		expect(entryNames).toHaveLength(1);
	});

	it('supports PNG output too', async () => {
		const codes = [fakeCode({ title: 'PNG test', type: 'dynamic', shortSlug: 'pngtest' })];
		const archive = buildQrZipArchive(codes, 'png', 'https://voquarn.link');
		const buf = await collect(archive);
		expect(buf.subarray(0, 2).toString()).toBe('PK');
	});
});
