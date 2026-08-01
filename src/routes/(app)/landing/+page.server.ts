import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getOwnerToken } from '$lib/server/owner';
import { deletePage, listPages, updatePage } from '$lib/server/landing/service';

export const load: PageServerLoad = async ({ cookies, locals }) => {
	const pages = await listPages(getOwnerToken(cookies));
	return {
		items: pages.map((p) => ({
			id: p.id,
			title: p.title,
			slug: p.slug,
			isPublished: p.isPublished,
			blockCount: p.blockCount,
			createdAt: p.createdAt.toISOString()
		})),
		locale: locals.locale
	};
};

export const actions: Actions = {
	togglePublish: async ({ request, cookies }) => {
		const form = await request.formData();
		const id = form.get('id');
		const isPublished = form.get('isPublished') === 'true';
		if (typeof id !== 'string') return fail(400, { message: 'Missing page id' });

		await updatePage(id, getOwnerToken(cookies), { isPublished });
		return { success: true };
	},

	remove: async ({ request, cookies }) => {
		const form = await request.formData();
		const id = form.get('id');
		if (typeof id !== 'string') return fail(400, { message: 'Missing page id' });

		await deletePage(id, getOwnerToken(cookies));
		return { success: true };
	}
};
