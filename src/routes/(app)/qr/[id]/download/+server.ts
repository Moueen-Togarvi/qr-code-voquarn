import { error, type RequestHandler } from '@sveltejs/kit';
import { env } from '$env/dynamic/public';
import { getOwnerToken } from '$lib/server/owner';
import { getOwnedCode } from '$lib/server/qr/service';
import { renderPngBuffer, renderSvg } from '$lib/server/qr/generate';
import { codeData, downloadName } from '$lib/qr/encode';

/**
 * Server-side export. This is the no-JavaScript path and the source for
 * dashboard downloads; it renders colour and error correction but not dot
 * shapes or the centre logo, which need a canvas. The create/edit pages export
 * the fully branded version client-side.
 */
export const GET: RequestHandler = async ({ params, url, cookies, request }) => {
	const format = url.searchParams.get('format') === 'png' ? 'png' : 'svg';
	const code = await getOwnedCode(params.id!, getOwnerToken(cookies));

	const shortDomain = env.PUBLIC_SHORT_DOMAIN || new URL(request.url).origin;

	let data: string;
	try {
		data = codeData(code, shortDomain);
	} catch {
		error(500, 'This code has no encodable content');
	}

	const filename = `${downloadName(code.title)}.${format}`;
	const disposition = `attachment; filename="${filename}"`;

	if (format === 'png') {
		const png = await renderPngBuffer(data, code.designConfig);
		return new Response(new Uint8Array(png), {
			headers: {
				'content-type': 'image/png',
				'content-disposition': disposition,
				'cache-control': 'private, no-store'
			}
		});
	}

	const svg = await renderSvg(data, code.designConfig);
	return new Response(svg, {
		headers: {
			'content-type': 'image/svg+xml',
			'content-disposition': disposition,
			'cache-control': 'private, no-store'
		}
	});
};
