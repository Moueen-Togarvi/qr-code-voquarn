/**
 * A video block never stores a raw embed URL or iframe src — that would let
 * anyone with page-edit access point an iframe at an arbitrary origin
 * (clickjacking risk, and no assurance the page is even embeddable). Instead
 * only a validated (provider, videoId) pair is stored, and the embed URL is
 * always *built* from that pair at render time, from a fixed template.
 */
export interface ParsedVideo {
	provider: 'youtube' | 'vimeo';
	videoId: string;
}

// Exported so the Zod block schema (`$lib/validation/landing.ts`) can enforce
// the exact same shape server-side — a video block's safety boundary is the
// id format, not just this parser's own call sites.
export const YOUTUBE_ID = /^[a-zA-Z0-9_-]{6,20}$/;
export const VIMEO_ID = /^\d{6,12}$/;

export function parseVideoUrl(input: string): ParsedVideo | null {
	let url: URL;
	try {
		url = new URL(input.trim());
	} catch {
		return null;
	}

	const host = url.hostname.replace(/^www\./, '');

	if (host === 'youtu.be') {
		const id = url.pathname.slice(1);
		return YOUTUBE_ID.test(id) ? { provider: 'youtube', videoId: id } : null;
	}

	if (host === 'youtube.com' || host === 'm.youtube.com') {
		const id = url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.split('/').pop();
		return id && YOUTUBE_ID.test(id) ? { provider: 'youtube', videoId: id } : null;
	}

	if (host === 'vimeo.com') {
		const id = url.pathname.split('/').filter(Boolean).pop();
		return id && VIMEO_ID.test(id) ? { provider: 'vimeo', videoId: id } : null;
	}

	return null;
}

/** The only place an embed URL is ever constructed — always from a validated id, never user input directly. */
export function embedUrl(video: ParsedVideo): string {
	return video.provider === 'youtube'
		? `https://www.youtube-nocookie.com/embed/${video.videoId}`
		: `https://player.vimeo.com/video/${video.videoId}`;
}
