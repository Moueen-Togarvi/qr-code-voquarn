import archiver from 'archiver';
import { renderPngBuffer, renderSvg } from './generate';
import { codeData, downloadName } from '$lib/qr/encode';
import type { QrCode } from '$lib/server/db/schema';

/**
 * Builds a ZIP archive of rendered QR images and returns it as the archiver
 * stream itself — the caller converts it to a Web `ReadableStream` for the
 * response body (`Readable.toWeb()`), so the download starts as soon as the
 * first file is ready rather than waiting for the whole batch to render and
 * buffer in memory first.
 *
 * Same server-side renderer as the single-code download route
 * (`/qr/[id]/download`): colour + error correction only, no dot/eye shapes or
 * logo — those need a browser canvas (`qr-code-styling`), which a bulk
 * server-side export can't run.
 */
export function buildQrZipArchive(
	codes: QrCode[],
	format: 'svg' | 'png',
	shortDomain: string
): archiver.Archiver {
	const archive = archiver('zip', { zlib: { level: 9 } });
	const usedNames = new Map<string, number>();

	void (async () => {
		try {
			for (const code of codes) {
				let data: string;
				try {
					data = codeData(code, shortDomain);
				} catch {
					continue; // a code with no encodable content (shouldn't happen) is skipped, not fatal to the batch
				}

				const rendered =
					format === 'png'
						? await renderPngBuffer(data, code.designConfig)
						: await renderSvg(data, code.designConfig);

				// Two rows can share a title; de-duplicate filenames so nothing
				// silently overwrites another entry inside the zip.
				const base = downloadName(code.title);
				const seen = usedNames.get(base) ?? 0;
				usedNames.set(base, seen + 1);
				const filename = `${base}${seen > 0 ? `-${seen + 1}` : ''}.${format}`;

				archive.append(rendered, { name: filename });
			}
		} finally {
			await archive.finalize();
		}
	})();

	return archive;
}
