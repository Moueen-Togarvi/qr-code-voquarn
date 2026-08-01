import { json, type RequestHandler } from '@sveltejs/kit';
import { getOwnerToken } from '$lib/server/owner';
import { getTimeseries } from '$lib/server/analytics/service';
import { parseAnalyticsQuery, granularitySchema } from '$lib/validation/analytics';
import { boundedGranularity, resolveRange } from '$lib/analytics/range';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const ownerToken = getOwnerToken(cookies);
	const query = parseAnalyticsQuery(url.searchParams);
	const range = resolveRange(query.range, query.from, query.to);
	const granularity = boundedGranularity(range, granularitySchema.parse(url.searchParams.get('granularity')));

	if (!ownerToken) return json({ granularity, points: [] });

	const points = await getTimeseries(ownerToken, range, granularity, query.codeId);
	return json({ granularity, points });
};
