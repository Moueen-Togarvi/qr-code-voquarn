import { fail } from '@sveltejs/kit';
import { env } from '$env/dynamic/public';
import type { Actions, PageServerLoad } from './$types';
import { getOwnerToken } from '$lib/server/owner';
import { deleteCode, listCodes, updateCode } from '$lib/server/qr/service';
import { renderDataUrl } from '$lib/server/qr/generate';
import { codeData, shortLink } from '$lib/qr/encode';
import { describeStaticContent } from '$lib/qr/payload';

export const load: PageServerLoad = async ({ cookies, url, locals }) => {
	const codes = await listCodes(getOwnerToken(cookies));
	const shortDomain = env.PUBLIC_SHORT_DOMAIN || url.origin;

	// Thumbnails are rendered server-side so the list paints with no JavaScript
	// and no layout shift. They intentionally skip logo/shape styling — the full
	// branded render is on the edit page.
	const items = await Promise.all(
		codes.map(async (code) => ({
			id: code.id,
			title: code.title,
			type: code.type,
			isActive: code.isActive,
			createdAt: code.createdAt.toISOString(),
			scanCount: code.scanCount,
			shortSlug: code.shortSlug,
			shortLink: code.shortSlug ? shortLink(code.shortSlug, shortDomain) : null,
			destination:
				code.type === 'dynamic'
					? code.destinationUrl
					: code.staticContent
						? describeStaticContent(code.staticContent)
						: null,
			thumbnail: await renderDataUrl(codeData(code, shortDomain), code.designConfig)
		}))
	);

	return { items, locale: locals.locale };
};

export const actions: Actions = {
	/**
	 * G1: pausing is a user action and only ever a user action. Nothing else in
	 * the system writes `is_active`.
	 */
	toggle: async ({ request, cookies }) => {
		const form = await request.formData();
		const id = form.get('id');
		const isActive = form.get('isActive') === 'true';
		if (typeof id !== 'string') return fail(400, { message: 'Missing code id' });

		await updateCode(id, getOwnerToken(cookies), { isActive });
		return { success: true };
	},

	/** Soft delete — the slug stays burned so it can never be reissued. */
	remove: async ({ request, cookies }) => {
		const form = await request.formData();
		const id = form.get('id');
		if (typeof id !== 'string') return fail(400, { message: 'Missing code id' });

		await deleteCode(id, getOwnerToken(cookies));
		return { success: true };
	}
};
