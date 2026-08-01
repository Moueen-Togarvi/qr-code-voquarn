import { describe, expect, it } from 'vitest';
import { embedUrl, parseVideoUrl } from './video';

describe('parseVideoUrl', () => {
	it('parses a standard youtube.com watch URL', () => {
		expect(parseVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({
			provider: 'youtube',
			videoId: 'dQw4w9WgXcQ'
		});
	});

	it('parses a youtu.be short URL', () => {
		expect(parseVideoUrl('https://youtu.be/dQw4w9WgXcQ')).toEqual({
			provider: 'youtube',
			videoId: 'dQw4w9WgXcQ'
		});
	});

	it('parses a vimeo.com URL', () => {
		expect(parseVideoUrl('https://vimeo.com/123456789')).toEqual({ provider: 'vimeo', videoId: '123456789' });
	});

	it('rejects an unsupported host outright', () => {
		expect(parseVideoUrl('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull();
	});

	// The whole safety boundary: no other host can be smuggled through, even
	// with a youtube-looking path, and garbage input never throws.
	it('rejects hosts that merely resemble youtube/vimeo', () => {
		expect(parseVideoUrl('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ')).toBeNull();
		expect(parseVideoUrl('https://evil.example/?redirect=youtube.com')).toBeNull();
	});

	it('rejects a malformed URL without throwing', () => {
		expect(parseVideoUrl('not a url')).toBeNull();
		expect(parseVideoUrl('')).toBeNull();
	});

	it('rejects an id containing characters outside the expected shape', () => {
		expect(parseVideoUrl('https://youtu.be/../../etc/passwd')).toBeNull();
		expect(parseVideoUrl('https://vimeo.com/not-numeric')).toBeNull();
	});
});

describe('embedUrl', () => {
	it('only ever builds a URL from the known-safe embed domains', () => {
		expect(embedUrl({ provider: 'youtube', videoId: 'abc123' })).toBe(
			'https://www.youtube-nocookie.com/embed/abc123'
		);
		expect(embedUrl({ provider: 'vimeo', videoId: '123456' })).toBe('https://player.vimeo.com/video/123456');
	});
});
