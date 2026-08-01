import { z } from 'zod';
import { LANDING_FONTS } from '$lib/landing/theme';
import { BLOCK_TYPES, IMAGE_MAX_BYTES, SOCIAL_PLATFORMS } from '$lib/landing/block';
import { VIMEO_ID, YOUTUBE_ID } from '$lib/landing/video';
import { destinationUrl, hexColor } from './qr';

const imageDataUri = z
	.string()
	.regex(/^data:image\/(png|jpeg|webp|gif);base64,/, 'Image must be a PNG, JPEG, WebP or GIF')
	.refine(
		(v) => (v.length - v.indexOf(',') - 1) * 0.75 <= IMAGE_MAX_BYTES,
		`Image must be under ${Math.round(IMAGE_MAX_BYTES / 1024)} KB`
	);

export const themeConfigSchema = z.object({
	background: hexColor,
	foreground: hexColor,
	accent: hexColor,
	font: z.enum(LANDING_FONTS as [string, ...string[]]),
	logo: imageDataUri.nullable().default(null)
});

const shortText = (max: number, message: string) => z.string().trim().min(1, message).max(max);

/**
 * Mirrors `BlockContent` in `$lib/landing/block.ts`. The video variant only
 * ever accepts a (provider, videoId) pair matching the exact id shape
 * `parseVideoUrl` produces — never a raw URL or embed string — so this schema
 * is itself the safety boundary, not just the UI that calls `parseVideoUrl`
 * before submitting.
 */
export const blockContentSchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('heading'),
		text: shortText(200, 'Heading text is required'),
		level: z.enum(['h1', 'h2', 'h3'])
	}),
	z.object({ type: z.literal('text'), text: shortText(4000, 'Text is required') }),
	z.object({ type: z.literal('image'), src: imageDataUri, alt: z.string().trim().max(200).default('') }),
	z.object({
		type: z.literal('button'),
		label: shortText(60, 'Button label is required'),
		url: destinationUrl
	}),
	z.object({
		type: z.literal('links'),
		items: z
			.array(z.object({ label: shortText(80, 'Label is required'), url: destinationUrl }))
			.max(20, 'Too many links in one block')
	}),
	z.object({
		type: z.literal('social'),
		items: z
			.array(z.object({ platform: z.enum(SOCIAL_PLATFORMS), url: destinationUrl }))
			.max(SOCIAL_PLATFORMS.length)
	}),
	z.object({
		type: z.literal('video'),
		provider: z.enum(['youtube', 'vimeo']),
		videoId: z.string()
	})
]).refine(
	(block) =>
		block.type !== 'video' ||
		(block.provider === 'youtube' ? YOUTUBE_ID : VIMEO_ID).test(block.videoId),
	{ message: 'Enter a valid YouTube or Vimeo URL' }
);

export const blockTypeSchema = z.enum(BLOCK_TYPES);

export const createBlockSchema = z.object({
	type: blockTypeSchema,
	content: blockContentSchema,
	sortOrder: z.number().int().min(0).max(999)
});

export const updateBlockSchema = z.object({
	content: blockContentSchema.optional(),
	sortOrder: z.number().int().min(0).max(999).optional()
});

const title = z.string().trim().min(1, 'Give this page a name').max(120);

export const createLandingPageSchema = z.object({
	title,
	themeConfig: themeConfigSchema,
	/** Reserved for "create from this code" convenience UX — see schema.ts's comment on landingPages.qrCodeId. */
	qrCodeId: z.string().uuid().optional()
});

export const updateLandingPageSchema = z.object({
	title: title.optional(),
	themeConfig: themeConfigSchema.optional(),
	isPublished: z.boolean().optional()
});

/** Full block list replace — the builder saves the whole ordered set at once, simpler than diffing inserts/updates/deletes per keystroke. */
export const replaceBlocksSchema = z.array(createBlockSchema).max(60, 'Too many blocks on one page');

export type ThemeConfigInput = z.infer<typeof themeConfigSchema>;
export type BlockContentInput = z.infer<typeof blockContentSchema>;
export type CreateLandingPageInput = z.infer<typeof createLandingPageSchema>;
export type UpdateLandingPageInput = z.infer<typeof updateLandingPageSchema>;
export type ReplaceBlocksInput = z.infer<typeof replaceBlocksSchema>;
