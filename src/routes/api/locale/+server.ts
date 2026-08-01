import { redirect, type RequestHandler } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { isLocale } from '$lib/i18n';
import { LOCALE_COOKIE } from '../../../hooks.server';

export const POST: RequestHandler = async ({ request, cookies }) => {
	const form = await request.formData();
	const locale = form.get('locale');
	const requested = form.get('redirectTo');

	if (isLocale(typeof locale === 'string' ? locale : null)) {
		cookies.set(LOCALE_COOKIE, locale as string, {
			path: '/',
			httpOnly: false,
			sameSite: 'lax',
			secure: !dev,
			maxAge: 60 * 60 * 24 * 365
		});
	}

	// Only ever bounce back to our own paths — an attacker-supplied absolute URL
	// here would turn the language switcher into an open redirect.
	const target =
		typeof requested === 'string' && requested.startsWith('/') && !requested.startsWith('//')
			? requested
			: '/';

	redirect(303, target);
};
