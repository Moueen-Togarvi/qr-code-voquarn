import { json, type RequestHandler } from '@sveltejs/kit';
import { z } from 'zod';
import { parseBulkCsv } from '$lib/validation/bulk';
import { designConfigSchema } from '$lib/validation/qr';
import { ensureOwnerToken } from '$lib/server/owner';
import { rateLimit } from '$lib/server/ratelimit';
import { createBulkCodes } from '$lib/server/qr/bulk';

/**
 * A single request can create up to 500 rows, so the limit is stricter and
 * the window longer than single-code creation — this protects the table from
 * a script looping the endpoint, not from a person occasionally uploading a
 * real spreadsheet.
 */
const LIMIT = 5;
const WINDOW_SECONDS = 600;

const bodySchema = z.object({
	csv: z.string().min(1, 'CSV is empty').max(2_000_000, 'CSV file is too large'),
	designConfig: designConfigSchema
});

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
	const limit = rateLimit(`bulk:${getClientAddress()}`, LIMIT, WINDOW_SECONDS);
	if (!limit.allowed) {
		return json({ message: 'Too many bulk uploads — try again later' }, {
			status: 429,
			headers: { 'retry-after': String(limit.retryAfterSeconds) }
		});
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ message: 'Invalid JSON body' }, { status: 400 });
	}

	const parsedBody = bodySchema.safeParse(body);
	if (!parsedBody.success) {
		return json({ message: parsedBody.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
	}

	// Re-parsed and re-validated server-side regardless of what the client's
	// own preview already showed — the client's Papaparse pass is a UX
	// convenience, never the authority.
	const { valid, errors, totalRows } = parseBulkCsv(parsedBody.data.csv);

	const ownerToken = ensureOwnerToken(cookies);
	const created = await createBulkCodes(valid, ownerToken, parsedBody.data.designConfig);

	return json({
		totalRows,
		createdCount: created.length,
		errorCount: errors.length,
		errors,
		created: created.map((c) => ({ id: c.id, title: c.title, type: c.type, shortSlug: c.shortSlug }))
	});
};
