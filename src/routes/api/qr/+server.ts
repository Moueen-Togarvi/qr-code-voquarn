import { json, type RequestHandler } from '@sveltejs/kit';
import { createQrSchema, fieldErrors } from '$lib/validation/qr';
import { ensureOwnerToken } from '$lib/server/owner';
import { rateLimit } from '$lib/server/ratelimit';
import { createCode } from '$lib/server/qr/service';

/** Creation is unauthenticated in Phase 1, so it is limited per client address. */
const LIMIT = 20;
const WINDOW_SECONDS = 60;

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
	const limit = rateLimit(`create:${getClientAddress()}`, LIMIT, WINDOW_SECONDS);
	if (!limit.allowed) {
		return json({ message: 'Too many requests' }, { status: 429, headers: { 'retry-after': String(limit.retryAfterSeconds) } });
	}

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ message: 'Invalid JSON body' }, { status: 400 });
	}

	const parsed = createQrSchema.safeParse(body);
	if (!parsed.success) {
		return json({ message: 'Validation failed', errors: fieldErrors(parsed.error) }, { status: 400 });
	}

	// The ownership cookie is only issued once someone actually creates
	// something — marketing visitors are never tagged.
	const ownerToken = ensureOwnerToken(cookies);
	const code = await createCode(parsed.data, ownerToken);

	return json({ id: code.id, shortSlug: code.shortSlug }, { status: 201 });
};
