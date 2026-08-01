import { env } from '$env/dynamic/public';
import type { PageServerLoad } from './$types';
import { getOwnerToken } from '$lib/server/owner';
import { getOwnedCode } from '$lib/server/qr/service';
import { listPages } from '$lib/server/landing/service';
import { shortLink } from '$lib/qr/encode';

export const load: PageServerLoad = async ({ params, cookies, url }) => {
	// Throws 404 for anything this browser does not own.
	const code = await getOwnedCode(params.id, getOwnerToken(cookies));
	const shortDomain = env.PUBLIC_SHORT_DOMAIN || url.origin;

	// Only published pages are offered — an unpublished one would 404 the
	// instant someone scanned the code, and G1 promises a scan always works.
	const pages = await listPages(getOwnerToken(cookies));
	const landingPages = pages
		.filter((p) => p.isPublished)
		.map((p) => ({ id: p.id, title: p.title, url: `${shortDomain.replace(/\/+$/, '')}/p/${p.slug}` }));

	return {
		code: {
			id: code.id,
			type: code.type,
			title: code.title,
			shortSlug: code.shortSlug,
			destinationUrl: code.destinationUrl,
			staticContent: code.staticContent,
			designConfig: code.designConfig,
			isActive: code.isActive
		},
		shortLink: code.shortSlug ? shortLink(code.shortSlug, shortDomain) : null,
		justCreated: url.searchParams.get('created') === '1',
		landingPages
	};
};
