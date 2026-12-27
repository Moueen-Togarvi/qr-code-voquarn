import { error, redirect, type RequestHandler } from '@sveltejs/kit';
import { waitUntil } from '@vercel/functions';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { qrCodes, qrScans } from '$lib/server/db/schema';
import { clientCountry, clientIp, hashIp, truncateUserAgent } from '$lib/server/privacy';
import { parseUserAgent } from '$lib/analytics/ua';
import { isValidSlugShape } from '$lib/qr/slug';

/**
 * The scan hot path. Every printed Voquarn code in the world eventually lands
 * here, so it does exactly one indexed lookup and nothing else on the critical
 * path.
 *
 * G1 lives in the WHERE clause: the only conditions that can stop a redirect
 * are the owner pausing the code or the owner deleting it. There is no expiry
 * column, no plan check, no quota — a code cannot be switched off by us.
 */
export const GET: RequestHandler = async ({ params, request, getClientAddress, setHeaders }) => {
	const slug = params.slug!;

	// Cheap shape check first so junk traffic never reaches the database.
	if (!isValidSlugShape(slug)) error(404, 'Link not found');

	const [code] = await db
		.select({
			id: qrCodes.id,
			destinationUrl: qrCodes.destinationUrl,
			isActive: qrCodes.isActive
		})
		.from(qrCodes)
		.where(and(eq(qrCodes.shortSlug, slug), isNull(qrCodes.deletedAt)))
		.limit(1);

	if (!code || !code.destinationUrl) error(404, 'Link not found');

	// Not awaited by the visitor; waitUntil keeps a serverless function alive until it lands
	waitUntil(logScan(code.id, request, getClientAddress));

	if (!code.isActive) {
		// Paused is a state the owner chose, not an error. It gets a real page
		// that says the code still belongs to them — never a 404 or a crash.
		redirect(302, `/paused/${slug}`);
	}

	// Destinations are editable, so this response must never be cached anywhere.
	setHeaders({ 'cache-control': 'no-store' });
	redirect(302, code.destinationUrl);
};

/**
 * Fire-and-forget. A scan must not wait on an insert: the person holding the
 * phone is standing in front of a poster, and a slow analytics write is not a
 * reason to make them wait. Losing a row to a crashed process is an acceptable
 * trade against adding latency to every scan.
 *
 * The raw IP lives only in this function's local scope, only long enough to
 * derive a hash (G3 pseudonym) and a country (G3 offline GeoIP fallback for
 * when there's no edge platform header) — never written anywhere itself.
 */
async function logScan(
	qrCodeId: string,
	request: Request,
	getClientAddress: () => string
): Promise<void> {
	let ip: string | null = null;
	try {
		ip = clientIp(request, getClientAddress());
	} catch {
		ip = null;
	}

	const userAgent = request.headers.get('user-agent');
	const { deviceType, os, browser } = parseUserAgent(userAgent);

	// Edge headers win when present. The bundled offline database is only loaded
	// when there are none, and never on Vercel, which always sends them.
	let country = clientCountry(request);
	if (!country && !process.env.VERCEL) {
		country = (await import('$lib/server/geo')).countryFromIp(ip);
	}

	await db
		.insert(qrScans)
		.values({
			qrCodeId,
			ipHash: ip ? hashIp(ip) : null,
			userAgent: truncateUserAgent(userAgent),
			country,
			deviceType,
			os,
			browser,
			referrer: request.headers.get('referer')?.slice(0, 512) || null
		})
		.catch((cause) => {
			console.error('[scan-log] failed to record scan', cause);
		});
}
