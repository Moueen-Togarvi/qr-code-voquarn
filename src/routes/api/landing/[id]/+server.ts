import { json, type RequestHandler } from '@sveltejs/kit';
import { updateLandingPageSchema } from '$lib/validation/landing';
import { fieldErrors } from '$lib/validation/qr';
import { getOwnerToken } from '$lib/server/owner';
import { deletePage, updatePage } from '$lib/server/landing/service';

export const PATCH: RequestHandler = async ({ params, request, cookies }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ message: 'Invalid JSON body' }, { status: 400 });
	}

	const parsed = updateLandingPageSchema.safeParse(body);
	if (!parsed.success) {
		return json({ message: 'Validation failed', errors: fieldErrors(parsed.error) }, { status: 400 });
	}

	// Ownership is enforced inside the service query, not here.
	const page = await updatePage(params.id!, getOwnerToken(cookies), parsed.data);
	return json({ id: page.id, slug: page.slug, isPublished: page.isPublished, updatedAt: page.updatedAt });
};

export const DELETE: RequestHandler = async ({ params, cookies }) => {
	await deletePage(params.id!, getOwnerToken(cookies));
	return new Response(null, { status: 204 });
};
