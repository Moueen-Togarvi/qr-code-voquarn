import QRCode from 'qrcode';
import { effectiveErrorCorrection, type DesignConfig } from '$lib/qr/design';

/**
 * Server-side rendering covers colour, margin and error correction — the parts
 * that live in the QR matrix itself.
 *
 * Dot/eye shapes and the centre logo are *not* rendered here: `qr-code-styling`
 * needs a DOM and a canvas, so those are drawn in the browser. That split is
 * intentional. Dashboard thumbnails and the no-JS export path come from this
 * function (fast, cacheable, works with JavaScript disabled); the branded
 * download comes from the client renderer.
 */
export async function renderSvg(data: string, design: DesignConfig): Promise<string> {
	return QRCode.toString(data, {
		type: 'svg',
		errorCorrectionLevel: effectiveErrorCorrection(design),
		margin: 2,
		color: { dark: design.foreground, light: design.background }
	});
}

export async function renderPngBuffer(
	data: string,
	design: DesignConfig,
	width = 1024
): Promise<Buffer> {
	return QRCode.toBuffer(data, {
		type: 'png',
		errorCorrectionLevel: effectiveErrorCorrection(design),
		margin: 2,
		width,
		color: { dark: design.foreground, light: design.background }
	});
}

export async function renderDataUrl(data: string, design: DesignConfig): Promise<string> {
	return QRCode.toDataURL(data, {
		errorCorrectionLevel: effectiveErrorCorrection(design),
		margin: 2,
		width: 320,
		color: { dark: design.foreground, light: design.background }
	});
}
