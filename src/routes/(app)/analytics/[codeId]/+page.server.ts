import { getOwnerToken } from '$lib/server/owner';
import { getOwnedCode } from '$lib/server/qr/service';
import { emptySummary, getSummary, getTimeseries } from '$lib/server/analytics/service';
import { boundedGranularity, resolveRange } from '$lib/analytics/range';
import type { PageServerLoad } from './$types';

/**
 * `getOwnedCode` 404s for anything this browser doesn't own — same gate as
 * the Phase 1 edit page — so a per-code analytics URL can't be used to probe
 * whether an id exists or peek at someone else's numbers.
 */
export const load: PageServerLoad = async ({ params, cookies, locals }) => {
	const ownerToken = getOwnerToken(cookies);
	const code = await getOwnedCode(params.codeId, ownerToken);

	const range = resolveRange('30d');
	const granularity = boundedGranularity(range, 'daily');

	// A static code never reaches our server when scanned (that's the whole
	// point of "static"), so it can never have scan rows — skip the queries
	// rather than run them against a code type that structurally can't match.
	if (code.type === 'static') {
		return {
			code,
			summary: emptySummary(code.id),
			timeseries: [],
			range: '30d' as const,
			granularity,
			locale: locals.locale
		};
	}

	const [summary, timeseries] = await Promise.all([
		getSummary(ownerToken!, range, code.id),
		getTimeseries(ownerToken!, range, granularity, code.id)
	]);

	return { code, summary, timeseries, range: '30d' as const, granularity, locale: locals.locale };
};
