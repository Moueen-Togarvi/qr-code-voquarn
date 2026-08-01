import { en } from './locales/en';
import { ur } from './locales/ur';
import { ar } from './locales/ar';

/**
 * G5 scaffold. Deliberately a plain typed dictionary rather than a compiler-
 * backed i18n library: Phase 1 only needs the *structure* — no hardcoded
 * strings in components, a locale on every request, and a layout that works in
 * both directions. Swapping this module for Paraglide later touches this file
 * and the locale files, not the pages.
 *
 * Full Urdu/Arabic rollout is a later phase; `ur`/`ar` currently fall through
 * to English for anything untranslated, which is why `t()` never throws.
 */
export const LOCALES = ['en', 'ur', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

const RTL_LOCALES = new Set<Locale>(['ur', 'ar']);

export const LOCALE_NAMES: Record<Locale, string> = {
	en: 'English',
	ur: 'اردو',
	ar: 'العربية'
};

export type Dictionary = typeof en;
export type TranslationKey = keyof Dictionary;

const dictionaries: Record<Locale, Partial<Dictionary>> = { en, ur, ar };

export function isLocale(value: string | null | undefined): value is Locale {
	return !!value && (LOCALES as readonly string[]).includes(value);
}

export function textDirection(locale: Locale): 'ltr' | 'rtl' {
	return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr';
}

export function isRtl(locale: Locale): boolean {
	return RTL_LOCALES.has(locale);
}

/** Falls back to English, then to the key itself, so a page never renders blank. */
export function translate(
	locale: Locale,
	key: TranslationKey,
	params?: Record<string, string | number>
): string {
	const value = dictionaries[locale]?.[key] ?? en[key] ?? key;
	if (!params) return value;
	return value.replace(/\{(\w+)\}/g, (match, name) =>
		name in params ? String(params[name]) : match
	);
}

/** Bound helper so components read `t('key')`. */
export function translator(locale: Locale) {
	return (key: TranslationKey, params?: Record<string, string | number>) =>
		translate(locale, key, params);
}

/** Picks the best supported locale from an Accept-Language header. */
export function negotiateLocale(header: string | null): Locale {
	if (!header) return DEFAULT_LOCALE;
	const candidates = header
		.split(',')
		.map((part) => {
			const [tag, q] = part.trim().split(';q=');
			return { tag: tag.trim().toLowerCase(), q: q ? Number(q) : 1 };
		})
		.sort((a, b) => b.q - a.q);

	for (const { tag } of candidates) {
		const base = tag.split('-')[0];
		if (isLocale(base)) return base;
	}
	return DEFAULT_LOCALE;
}
