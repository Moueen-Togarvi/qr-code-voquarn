import QRCodeStyling from 'qr-code-styling';
import { effectiveErrorCorrection, type DesignConfig } from '$lib/qr/design';

/**
 * Browser-side branded renderer. `qr-code-styling` needs DOM + canvas, so this
 * module must never be imported from server code — hence the `.client` suffix.
 */
function options(data: string, design: DesignConfig, size: number) {
	return {
		width: size,
		height: size,
		type: 'svg' as const,
		data,
		margin: 8,
		qrOptions: { errorCorrectionLevel: effectiveErrorCorrection(design) },
		image: design.logo ?? undefined,
		imageOptions: { crossOrigin: 'anonymous', margin: 6, imageSize: 0.35, hideBackgroundDots: true },
		dotsOptions: { color: design.foreground, type: design.dotShape },
		backgroundOptions: { color: design.background },
		cornersSquareOptions: { color: design.foreground, type: design.eyeShape },
		cornersDotOptions: { color: design.foreground }
	};
}

export function createRenderer(data: string, design: DesignConfig, size = 280) {
	return new QRCodeStyling(options(data, design, size));
}

export function updateRenderer(
	instance: QRCodeStyling,
	data: string,
	design: DesignConfig,
	size = 280
) {
	instance.update(options(data, design, size));
}

/** Downloads keep the full branding, unlike the server SVG path. */
export async function download(
	data: string,
	design: DesignConfig,
	extension: 'svg' | 'png',
	name: string
) {
	const instance = new QRCodeStyling({
		...options(data, design, 1024),
		type: extension === 'png' ? 'canvas' : 'svg'
	});
	await instance.download({ name, extension });
}
