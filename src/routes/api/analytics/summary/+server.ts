import { json, type RequestHandler } from '@sveltejs/kit';
import { getOwnerToken } from '$lib/server/owner';
import { emptySummary, getSummary } from '$lib/server/analytics/service';
import { parseAnalyticsQuery } from '$lib/validation/analytics';
import { resolveRange } from '$lib/analytics/range';

/**
 * GET-only and side-effect-free by design: viewing analytics must never
 * itself create an owner-token cookie. A browser with no codes yet gets a
 * zero-valued summary without ever touching the database.
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	const ownerToken = getOwnerToken(cookies);
	const query = parseAnalyticsQuery(url.searchParams);
	const range = resolveRange(query.range, query.from, query.to);

	if (!ownerToken) return json(emptySummary(query.codeId));

	const summary = await getSummary(ownerToken, range, query.codeId);
	return json(summary);
};
