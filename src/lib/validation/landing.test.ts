import { describe, expect, it } from 'vitest';
import { blockContentSchema, replaceBlocksSchema, themeConfigSchema } from './landing';
import { DEFAULT_THEME } from '$lib/landing/theme';

describe('blockContentSchema', () => {
	it('accepts a valid block of each type', () => {
		const cases = [
			{ type: 'heading', text: 'Hi', level: 'h1' },
			{ type: 'text', text: 'Hello world' },
			{ type: 'button', label: 'Click', url: 'https://example.com' },
			{ type: 'links', items: [{ label: 'A', url: 'https://example.com' }] },
			{ type: 'social', items: [{ platform: 'instagram', url: 'https://instagram.com/x' }] },
			{ type: 'video', provider: 'youtube', videoId: 'dQw4w9WgXcQ' }
		];
		for (const block of cases) {
			expect(blockContentSchema.safeParse(block).success).toBe(true);
		}
	});

	// This is the actual safety boundary for embedded video — a videoId that
	// doesn't match the provider's real id shape must never validate, however
	// it got there (a tampered request, not just the UI's own video.ts call).
	it('rejects a video block whose videoId does not match its provider\'s id shape', () => {
		expect(
			blockContentSchema.safeParse({ type: 'video', provider: 'youtube', videoId: 'not valid!!' }).success
		).toBe(false);
		expect(blockContentSchema.safeParse({ type: 'video', provider: 'vimeo', videoId: 'abc' }).success).toBe(
			false
		);
	});

	it('rejects a button with an unsafe URL scheme, same as a QR destination', () => {
		const result = blockContentSchema.safeParse({ type: 'button', label: 'X', url: 'javascript:alert(1)' });
		expect(result.success).toBe(false);
	});

	it('rejects an empty heading/text', () => {
		expect(blockContentSchema.safeParse({ type: 'heading', text: '', level: 'h1' }).success).toBe(false);
		expect(blockContentSchema.safeParse({ type: 'text', text: '' }).success).toBe(false);
	});

	it('rejects too many items in a links block', () => {
		const items = Array.from({ length: 21 }, (_, i) => ({ label: `L${i}`, url: 'https://example.com' }));
		expect(blockContentSchema.safeParse({ type: 'links', items }).success).toBe(false);
	});

	it('rejects an unknown block type', () => {
		expect(blockContentSchema.safeParse({ type: 'iframe', src: 'https://evil.example' }).success).toBe(false);
	});
});

describe('themeConfigSchema', () => {
	it('accepts the default theme', () => {
		expect(themeConfigSchema.safeParse(DEFAULT_THEME).success).toBe(true);
	});

	it('rejects an invalid hex colour', () => {
		expect(themeConfigSchema.safeParse({ ...DEFAULT_THEME, accent: 'red' }).success).toBe(false);
	});

	it('rejects a logo that is not a supported image data URI', () => {
		expect(
			themeConfigSchema.safeParse({ ...DEFAULT_THEME, logo: 'data:text/html;base64,PHNjcmlwdD4=' }).success
		).toBe(false);
	});
});

describe('replaceBlocksSchema', () => {
	it('accepts an empty list (clearing all blocks)', () => {
		expect(replaceBlocksSchema.safeParse([]).success).toBe(true);
	});

	it('rejects more than 60 blocks on one page', () => {
		const blocks = Array.from({ length: 61 }, (_, i) => ({
			type: 'text',
			content: { type: 'text', text: `Block ${i}` },
			sortOrder: i
		}));
		expect(replaceBlocksSchema.safeParse(blocks).success).toBe(false);
	});
});
