import geoip from 'geoip-lite';

/**
 * Offline GeoIP fallback for scan-time country resolution.
 *
 * Phase 1's `clientCountry()` only reads Vercel/Cloudflare edge headers, which
 * is null anywhere else — local dev, Railway, a plain Node box. `geoip-lite`
 * ships its own bundled database and does the whole lookup in-process with no
 * network call, so this stays consistent with G3: nothing about the visitor
 * ever leaves the server.
 *
 * G3 boundary: `geoip-lite` also returns city name and lat/long. Only
 * `.country` is ever read here — city/coordinates are deliberately left on
 * the table, matching the "country-level only" commitment.
 */
export function countryFromIp(ip: string | null): string | null {
	if (!ip) return null;
	return geoip.lookup(ip)?.country || null;
}
