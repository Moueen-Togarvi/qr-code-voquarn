import { json, type RequestHandler } from '@sveltejs/kit';
import { fieldErrors, updateQrSchema } from '$lib/validation/qr';
import { getOwnerToken } from '$lib/server/owner';
import { deleteCode, updateCode } from '$lib/server/qr/service';

export const PATCH: RequestHandler = async ({ params, request, cookies }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ message: 'Invalid JSON body' }, { status: 400 });
	}

	const parsed = updateQrSchema.safeParse(body);
	if (!parsed.success) {
		return json({ message: 'Validation failed', errors: fieldErrors(parsed.error) }, { status: 400 });
	}

	// Ownership is enforced inside the service query, not here.
	const code = await updateCode(params.id!, getOwnerToken(cookies), parsed.data);
	return json({ id: code.id, isActive: code.isActive, updatedAt: code.updatedAt });
};

export const DELETE: RequestHandler = async ({ params, cookies }) => {
	await deleteCode(params.id!, getOwnerToken(cookies));
	return new Response(null, { status: 204 });
};
