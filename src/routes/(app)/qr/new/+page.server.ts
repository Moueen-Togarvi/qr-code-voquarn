import { env } from '$env/dynamic/public';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url }) => {
	return { shortDomain: env.PUBLIC_SHORT_DOMAIN || url.origin };
};
