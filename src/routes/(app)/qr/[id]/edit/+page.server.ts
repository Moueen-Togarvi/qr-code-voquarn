import { env } from '$env/dynamic/public';
import type { PageServerLoad } from './$types';
import { getOwnerToken } from '$lib/server/owner';
import { getOwnedCode } from '$lib/server/qr/service';
import { shortLink } from '$lib/qr/encode';

export const load: PageServerLoad = async ({ params, cookies, url }) => {
	// Throws 404 for anything this browser does not own.
	const code = await getOwnedCode(params.id, getOwnerToken(cookies));
	const shortDomain = env.PUBLIC_SHORT_DOMAIN || url.origin;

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
		justCreated: url.searchParams.get('created') === '1'
	};
};
