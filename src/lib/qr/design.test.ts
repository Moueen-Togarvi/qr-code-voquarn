import { describe, expect, it } from 'vitest';
import {
	DEFAULT_DESIGN,
	contrastRatio,
	effectiveErrorCorrection,
	isScannable
} from './design';

describe('contrast', () => {
	it('scores black on white at the maximum', () => {
		expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
	});

	it('is order-independent', () => {
		expect(contrastRatio('#123456', '#fedcba')).toBeCloseTo(contrastRatio('#fedcba', '#123456'), 6);
	});

	// The common user error is a pale-on-white code that looks fine on screen
	// and cannot be read off a printed page.
	it('flags low-contrast combinations as unscannable', () => {
		expect(isScannable({ ...DEFAULT_DESIGN, foreground: '#d8d8d8', background: '#ffffff' })).toBe(
			false
		);
		expect(isScannable(DEFAULT_DESIGN)).toBe(true);
	});
});

describe('error correction', () => {
	it('forces High whenever a logo covers the centre', () => {
		expect(
			effectiveErrorCorrection({ ...DEFAULT_DESIGN, errorCorrection: 'L', logo: 'data:image/png;base64,AAA' })
		).toBe('H');
	});

	it('respects the chosen level without a logo', () => {
		expect(effectiveErrorCorrection({ ...DEFAULT_DESIGN, errorCorrection: 'L', logo: null })).toBe('L');
	});
});
