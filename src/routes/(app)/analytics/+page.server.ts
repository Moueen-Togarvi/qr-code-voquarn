import { getOwnerToken } from '$lib/server/owner';
import { emptySummary, getSummary, getTimeseries } from '$lib/server/analytics/service';
import { boundedGranularity, resolveRange } from '$lib/analytics/range';
import type { PageServerLoad } from './$types';

/**
 * SSR's the default view (last 30 days, daily) so the dashboard has content
 * on first paint and with JavaScript disabled. Changing the range/granularity
 * afterwards is a client-side re-fetch against the same API the SSR path
 * calls into — see the API routes under /api/analytics.
 */
export const load: PageServerLoad = async ({ cookies, locals }) => {
	const ownerToken = getOwnerToken(cookies);
	const range = resolveRange('30d');
	const granularity = boundedGranularity(range, 'daily');

	if (!ownerToken) {
		return {
			summary: emptySummary(),
			timeseries: [],
			range: '30d' as const,
			granularity,
			locale: locals.locale
		};
	}

	const [summary, timeseries] = await Promise.all([
		getSummary(ownerToken, range),
		getTimeseries(ownerToken, range, granularity)
	]);

	return { summary, timeseries, range: '30d' as const, granularity, locale: locals.locale };
};
