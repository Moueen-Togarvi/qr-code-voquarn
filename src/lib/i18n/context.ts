import { getContext, setContext } from 'svelte';
import { translator, type Locale, type TranslationKey } from './index';

const KEY = Symbol('voquarn.i18n');

export type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string;

interface I18nContext {
	readonly locale: Locale;
	readonly dir: 'ltr' | 'rtl';
	readonly t: Translate;
}

/** Set once in the root layout; every component below reads it. */
export function setI18nContext(get: () => { locale: Locale; dir: 'ltr' | 'rtl' }) {
	setContext<I18nContext>(KEY, {
		get locale() {
			return get().locale;
		},
		get dir() {
			return get().dir;
		},
		get t() {
			return translator(get().locale);
		}
	});
}

export function useI18n(): I18nContext {
	const ctx = getContext<I18nContext>(KEY);
	if (!ctx) throw new Error('i18n context missing — is this component under the root layout?');
	return ctx;
}
