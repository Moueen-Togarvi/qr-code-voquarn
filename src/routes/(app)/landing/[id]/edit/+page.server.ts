import { getOwnerToken } from '$lib/server/owner';
import { getOwnedPageWithBlocks } from '$lib/server/landing/service';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, cookies }) => {
	// Throws 404 for anything this browser doesn't own.
	const { page, blocks } = await getOwnedPageWithBlocks(params.id, getOwnerToken(cookies));

	return {
		page: {
			id: page.id,
			title: page.title,
			slug: page.slug,
			isPublished: page.isPublished,
			themeConfig: page.themeConfig
		},
		blocks: blocks.map((b) => ({ id: b.id, type: b.type, content: b.content, sortOrder: b.sortOrder }))
	};
};
