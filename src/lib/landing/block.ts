/**
 * Landing page block content. Same pattern as `$lib/qr/payload.ts`'s
 * `StaticContent`: a pure discriminated union, persisted as jsonb, rendered
 * with plain (auto-escaping) interpolation — never `{@html ...}` — since this
 * content is shown on a public page and every field here is user-supplied.
 */

// `as const` tuples, not `Type[]` — schema.ts builds a pgEnum directly from
// BLOCK_TYPES, which requires a non-empty literal tuple, not a plain array.
export const BLOCK_TYPES = ['heading', 'text', 'image', 'button', 'links', 'social', 'video'] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export const SOCIAL_PLATFORMS = [
	'instagram',
	'twitter',
	'facebook',
	'tiktok',
	'youtube',
	'linkedin',
	'website'
] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export type BlockContent =
	| { type: 'heading'; text: string; level: 'h1' | 'h2' | 'h3' }
	| { type: 'text'; text: string }
	| { type: 'image'; src: string; alt: string }
	| { type: 'button'; label: string; url: string }
	| { type: 'links'; items: { label: string; url: string }[] }
	| { type: 'social'; items: { platform: SocialPlatform; url: string }[] }
	/** `videoId` is extracted and validated at write time — never a raw embed URL, see $lib/landing/video.ts. */
	| { type: 'video'; provider: 'youtube' | 'vimeo'; videoId: string };

export const IMAGE_MAX_BYTES = 300 * 1024;

export function defaultBlockContent(type: BlockType): BlockContent {
	switch (type) {
		case 'heading':
			return { type: 'heading', text: '', level: 'h2' };
		case 'text':
			return { type: 'text', text: '' };
		case 'image':
			return { type: 'image', src: '', alt: '' };
		case 'button':
			return { type: 'button', label: '', url: '' };
		case 'links':
			return { type: 'links', items: [] };
		case 'social':
			return { type: 'social', items: [] };
		case 'video':
			return { type: 'video', provider: 'youtube', videoId: '' };
	}
}
