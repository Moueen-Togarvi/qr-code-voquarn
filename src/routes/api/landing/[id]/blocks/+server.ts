import { json, type RequestHandler } from '@sveltejs/kit';
import { replaceBlocksSchema } from '$lib/validation/landing';
import { fieldErrors } from '$lib/validation/qr';
import { getOwnerToken } from '$lib/server/owner';
import { replaceBlocks } from '$lib/server/landing/service';

/** PUT — this replaces the entire block list for the page, not a partial patch. */
export const PUT: RequestHandler = async ({ params, request, cookies }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ message: 'Invalid JSON body' }, { status: 400 });
	}

	const parsed = replaceBlocksSchema.safeParse(body);
	if (!parsed.success) {
		return json({ message: 'Validation failed', errors: fieldErrors(parsed.error) }, { status: 400 });
	}

	const blocks = await replaceBlocks(params.id!, getOwnerToken(cookies), parsed.data);
	return json({ blocks: blocks.map((b) => ({ id: b.id, type: b.type, sortOrder: b.sortOrder })) });
};
