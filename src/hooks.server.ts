import type { Handle } from '@sveltejs/kit';
import { DEFAULT_LOCALE, isLocale, negotiateLocale, textDirection } from '$lib/i18n';
import { getOwnerToken } from '$lib/server/owner';
import { sweepRateLimits } from '$lib/server/ratelimit';

export const LOCALE_COOKIE = 'voquarn_locale';

/**
 * G5: every request resolves a locale and a direction, and `app.html` stamps
 * them onto <html>. Doing this in the hook rather than per-page is what makes
 * RTL a property of the document instead of something each page remembers.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const cookieLocale = event.cookies.get(LOCALE_COOKIE);
	const locale = isLocale(cookieLocale)
		? cookieLocale
		: negotiateLocale(event.request.headers.get('accept-language')) || DEFAULT_LOCALE;

	event.locals.locale = locale;
	event.locals.dir = textDirection(locale);
	event.locals.ownerToken = getOwnerToken(event.cookies);

	sweepRateLimits();

	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('%lang%', locale).replace('%dir%', event.locals.dir)
	});
};
