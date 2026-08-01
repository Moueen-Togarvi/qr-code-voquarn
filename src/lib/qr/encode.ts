import { encodeStaticContent, type StaticContent } from './payload';

export interface EncodableCode {
	type: 'static' | 'dynamic';
	shortSlug: string | null;
	staticContent: StaticContent | null;
}

export function shortLink(slug: string, shortDomain: string): string {
	return `${shortDomain.replace(/\/+$/, '')}/${slug}`;
}

/**
 * The single answer to "what string goes into the matrix".
 *
 * A dynamic code encodes our short link — never the destination — which is
 * precisely why the destination can change without reprinting. Both the live
 * preview and the export path call this, so a downloaded code can never encode
 * something different from what the user saw.
 */
export function codeData(code: EncodableCode, shortDomain: string): string {
	if (code.type === 'dynamic') {
		if (!code.shortSlug) throw new Error('Dynamic code is missing its slug');
		return shortLink(code.shortSlug, shortDomain);
	}
	if (!code.staticContent) throw new Error('Static code is missing its content');
	return encodeStaticContent(code.staticContent);
}

/** Filesystem-safe name for downloads. */
export function downloadName(title: string): string {
	const slug = title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 48);
	return slug || 'voquarn-qr';
}
