import { json, type RequestHandler } from '@sveltejs/kit';
import { createLandingPageSchema } from '$lib/validation/landing';
import { fieldErrors } from '$lib/validation/qr';
import { ensureOwnerToken } from '$lib/server/owner';
import { rateLimit } from '$lib/server/ratelimit';
import { createPage } from '$lib/server/landing/service';

const LIMIT = 20;
const WINDOW_SECONDS = 60;

export const POST: RequestHandler = async ({ request, cookies, getClientAddress }) => {
	const limit = rateLimit(`landing-create:${getClientAddress()}`, LIMIT, WINDOW_SECONDS);
	if (!limit.allowed) {
		return json({ message: 'Too many requests' }, {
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

	const parsed = createLandingPageSchema.safeParse(body);
	if (!parsed.success) {
		return json({ message: 'Validation failed', errors: fieldErrors(parsed.error) }, { status: 400 });
	}

	const ownerToken = ensureOwnerToken(cookies);
	const page = await createPage(parsed.data, ownerToken);

	return json({ id: page.id, slug: page.slug }, { status: 201 });
};
