import { env } from '$env/dynamic/public';
import type { PageServerLoad } from './$types';
import { getOwnerToken } from '$lib/server/owner';
import { listPages } from '$lib/server/landing/service';

export const load: PageServerLoad = async ({ url, cookies }) => {
	const shortDomain = env.PUBLIC_SHORT_DOMAIN || url.origin;

	// Read-only: loading this page must never itself create the owner-token
	// cookie. A first-time visitor with no prior codes just gets an empty list.
	const pages = await listPages(getOwnerToken(cookies));
	const landingPages = pages
		.filter((p) => p.isPublished)
		.map((p) => ({ id: p.id, title: p.title, url: `${shortDomain.replace(/\/+$/, '')}/p/${p.slug}` }));

	return { shortDomain, landingPages };
};
