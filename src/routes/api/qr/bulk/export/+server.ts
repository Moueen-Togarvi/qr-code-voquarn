import { Readable } from 'node:stream';
import { error, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { env } from '$env/dynamic/public';
import { getOwnerToken } from '$lib/server/owner';
import { getOwnedCodesByIds } from '$lib/server/qr/bulk';
import { buildQrZipArchive } from '$lib/server/qr/zip';

const bodySchema = z.object({
	ids: z.array(z.string().uuid()).min(1).max(500),
	format: z.enum(['svg', 'png']).default('svg')
});

/**
 * POST, not GET — up to 500 UUIDs would blow past a safe URL-length budget
 * as a query string.
 */
export const POST: RequestHandler = async ({ request, cookies }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, 'Invalid JSON body');
	}

	const parsed = bodySchema.safeParse(body);
	if (!parsed.success) error(400, parsed.error.issues[0]?.message ?? 'Invalid request');

	const codes = await getOwnedCodesByIds(parsed.data.ids, getOwnerToken(cookies));
	if (codes.length === 0) error(404, 'No matching codes found');

	const shortDomain = env.PUBLIC_SHORT_DOMAIN || new URL(request.url).origin;
	const archive = buildQrZipArchive(codes, parsed.data.format, shortDomain);

	return new Response(Readable.toWeb(archive) as ReadableStream, {
		headers: {
			'content-type': 'application/zip',
			'content-disposition': `attachment; filename="voquarn-qr-codes.zip"`,
			'cache-control': 'private, no-store'
		}
	});
};
