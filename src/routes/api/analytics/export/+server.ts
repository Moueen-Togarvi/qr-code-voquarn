import type { RequestHandler } from '@sveltejs/kit';
import { getOwnerToken } from '$lib/server/owner';
import { getExportRows } from '$lib/server/analytics/service';
import { parseAnalyticsQuery } from '$lib/validation/analytics';
import { resolveRange } from '$lib/analytics/range';
import { toCsv } from '$lib/analytics/csv';

const HEADERS = ['code', 'scanned_at', 'country', 'device_type', 'os', 'browser', 'referrer'];

/**
 * CSV only. `ip_hash` is deliberately excluded from the exported columns: it
 * has no analytical value to the person exporting (a one-way, daily-rotating
 * hash correlates to nothing they can see), so including it would only make
 * the export look like it's handing over tracking data it isn't.
 */
export const GET: RequestHandler = async ({ url, cookies }) => {
	const ownerToken = getOwnerToken(cookies);
	const query = parseAnalyticsQuery(url.searchParams);
	const range = resolveRange(query.range, query.from, query.to);

	const rows = ownerToken ? await getExportRows(ownerToken, range, query.codeId) : [];

	const csv = toCsv(
		HEADERS,
		rows.map((r) => [
			r.title,
			r.scannedAt.toISOString(),
			r.country,
			r.deviceType,
			r.os,
			r.browser,
			r.referrer
		])
	);

	return new Response(csv, {
		headers: {
			'content-type': 'text/csv; charset=utf-8',
			'content-disposition': `attachment; filename="voquarn-scans-${range.from.toISOString().slice(0, 10)}-to-${range.to.toISOString().slice(0, 10)}.csv"`,
			'cache-control': 'private, no-store'
		}
	});
};
