import { error } from '@sveltejs/kit';
import { getPublishedPageBySlug } from '$lib/server/landing/service';
import type { PageServerLoad } from './$types';

/**
 * No ownership check here — this is the public route. `getPublishedPageBySlug`
 * already 404s an unpublished or soft-deleted page the exact same way it
 * 404s an unknown slug, so this URL can never be used to tell "draft" apart
 * from "never existed".
 */
export const load: PageServerLoad = async ({ params }) => {
	const result = await getPublishedPageBySlug(params.slug);
	if (!result) error(404, 'Page not found');
	return result;
};
