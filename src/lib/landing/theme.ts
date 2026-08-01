/**
 * A landing page's visual theme. Deliberately a separate type from
 * `$lib/qr/design.ts`'s `DesignConfig` rather than reused: a QR code's design
 * (dot shape, eye shape, error correction) has no meaning on a webpage, and a
 * page's font/background have no meaning on a QR code. They share a *pattern*
 * (colour pickers, a logo), not a shape.
 */

export type LandingFont = 'sans' | 'serif' | 'mono';
export const LANDING_FONTS: LandingFont[] = ['sans', 'serif', 'mono'];

export interface LandingTheme {
	background: string;
	foreground: string;
	accent: string;
	font: LandingFont;
	/** data: URI, capped — see IMAGE_MAX_BYTES in $lib/landing/block.ts. Same no-object-storage constraint as Phase 1's QR logo. */
	logo: string | null;
}

export const DEFAULT_THEME: LandingTheme = {
	background: '#ffffff',
	foreground: '#0f172a',
	accent: '#1f47eb',
	font: 'sans',
	logo: null
};
