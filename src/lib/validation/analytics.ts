import { z } from 'zod';
import { GRANULARITIES, RANGE_PRESETS } from '$lib/analytics/range';

/**
 * Query-param parsing for the analytics API. Deliberately forgiving —
 * `.catch()` falls back to a sane default rather than 400ing — because a bad
 * or stale `range`/`granularity` value in a bookmarked URL should degrade to
 * "show me something reasonable", not break the dashboard.
 */
export const rangePresetSchema = z.enum(RANGE_PRESETS).catch('30d');
export const granularitySchema = z.enum(GRANULARITIES).catch('daily');
export const codeIdSchema = z.string().uuid().optional().catch(undefined);

export interface AnalyticsQuery {
	range: (typeof RANGE_PRESETS)[number];
	from: string | null;
	to: string | null;
	codeId: string | undefined;
}

export function parseAnalyticsQuery(params: URLSearchParams): AnalyticsQuery {
	return {
		range: rangePresetSchema.parse(params.get('range')),
		from: params.get('from'),
		to: params.get('to'),
		codeId: codeIdSchema.parse(params.get('codeId') ?? undefined)
	};
}
