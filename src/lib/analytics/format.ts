import type { Granularity } from './range';

/** G5: numbers/dates are locale-aware everywhere in the analytics UI. */

export function formatBucketLabel(date: Date, granularity: Granularity, locale: string): string {
	switch (granularity) {
		case 'hourly':
			return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(date);
		case 'daily':
		case 'weekly':
			return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(date);
		case 'monthly':
			return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(date);
	}
}

export function formatNumber(n: number, locale: string): string {
	return new Intl.NumberFormat(locale).format(n);
}

/** null means "no prior-period baseline" — rendered as a dash, never a fake 0%. */
export function formatPercent(n: number | null, locale: string): string {
	if (n === null) return '—';
	const sign = n > 0 ? '+' : '';
	return `${sign}${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)}%`;
}

/**
 * `Intl.DisplayNames` is built into the JS runtime — no dependency needed to
 * turn a stored 2-letter country code into a readable, localised name.
 */
export function formatCountryName(code: string, locale: string): string {
	try {
		return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code;
	} catch {
		return code;
	}
}

