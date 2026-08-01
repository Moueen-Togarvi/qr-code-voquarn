/**
 * Branded design config, persisted as `qr_codes.design_config` jsonb.
 *
 * Phase 1 has no object storage, so an uploaded centre logo is kept as a
 * size-capped data URI on the row itself. That is a deliberate trade: it keeps
 * the phase dependency-free, and the cap stops the column from becoming a
 * dumping ground. When a blob store arrives, `logo` becomes a URL and nothing
 * else in the pipeline changes.
 */

export const LOGO_MAX_BYTES = 100 * 1024;

export type DotShape = 'square' | 'rounded' | 'dots' | 'classy' | 'extra-rounded';
export type EyeShape = 'square' | 'dot' | 'extra-rounded';
export type ErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface DesignConfig {
	foreground: string;
	background: string;
	dotShape: DotShape;
	eyeShape: EyeShape;
	/** data: URI, or null. */
	logo: string | null;
	errorCorrection: ErrorCorrection;
}

export const DOT_SHAPES: DotShape[] = ['square', 'rounded', 'dots', 'classy', 'extra-rounded'];
export const EYE_SHAPES: EyeShape[] = ['square', 'dot', 'extra-rounded'];

export const DEFAULT_DESIGN: DesignConfig = {
	foreground: '#0f172a',
	background: '#ffffff',
	dotShape: 'square',
	eyeShape: 'square',
	logo: null,
	// A centre logo punches a hole in the matrix, so a logo forces high
	// redundancy or the code stops scanning on cheap phone cameras.
	errorCorrection: 'M'
};

export function effectiveErrorCorrection(design: DesignConfig): ErrorCorrection {
	return design.logo ? 'H' : design.errorCorrection;
}

/**
 * Dark-on-light with enough separation is what scanners actually need; the
 * common failure mode is a user picking a pale foreground and printing a code
 * nothing can read. Rough relative-luminance contrast, WCAG formula.
 */
export function contrastRatio(hexA: string, hexB: string): number {
	const lum = (hex: string) => {
		const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
		if (!m) return 0;
		const int = parseInt(m[1], 16);
		const channels = [(int >> 16) & 255, (int >> 8) & 255, int & 255].map((c) => {
			const s = c / 255;
			return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
		});
		return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
	};
	const a = lum(hexA);
	const b = lum(hexB);
	return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Below this, phone cameras start failing in ordinary light. */
export const MIN_SCANNABLE_CONTRAST = 4;

export function isScannable(design: DesignConfig): boolean {
	return contrastRatio(design.foreground, design.background) >= MIN_SCANNABLE_CONTRAST;
}
