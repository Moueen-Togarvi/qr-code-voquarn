import { z } from 'zod';
import { DOT_SHAPES, EYE_SHAPES, LOGO_MAX_BYTES } from '$lib/qr/design';

/**
 * A dynamic code is a redirector we host. Anything other than http(s) turns it
 * into a delivery vehicle — `javascript:` for XSS in embedding apps, `data:`
 * for inline phishing payloads, app schemes for silent deep-links. Allowlist,
 * never blocklist.
 */
const SAFE_PROTOCOLS = new Set(['http:', 'https:']);

export function isSafeDestination(value: string): boolean {
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	if (!SAFE_PROTOCOLS.has(url.protocol)) return false;
	// Embedded credentials are a classic "looks like the real domain" trick.
	if (url.username || url.password) return false;
	return url.hostname.length > 0;
}

export const destinationUrl = z
	.string()
	.trim()
	.min(1, 'Destination URL is required')
	.max(2048, 'Destination URL is too long')
	.refine(isSafeDestination, 'Enter a full http:// or https:// URL');

export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex colour');

const dataUriLogo = z
	.string()
	.regex(/^data:image\/(png|jpeg|webp|svg\+xml);base64,/, 'Logo must be a PNG, JPEG, WebP or SVG')
	.refine(
		// base64 inflates by 4/3; compare against the decoded size.
		(v) => (v.length - v.indexOf(',') - 1) * 0.75 <= LOGO_MAX_BYTES,
		`Logo must be under ${Math.round(LOGO_MAX_BYTES / 1024)} KB`
	);

export const designConfigSchema = z.object({
	foreground: hexColor,
	background: hexColor,
	dotShape: z.enum(DOT_SHAPES as [string, ...string[]]),
	eyeShape: z.enum(EYE_SHAPES as [string, ...string[]]),
	logo: dataUriLogo.nullable().default(null),
	errorCorrection: z.enum(['L', 'M', 'Q', 'H'])
});

export const staticContentSchema = z.discriminatedUnion('kind', [
	z.object({ kind: z.literal('url'), url: destinationUrl }),
	z.object({ kind: z.literal('text'), text: z.string().trim().min(1, 'Text is required').max(1200) }),
	z.object({
		kind: z.literal('wifi'),
		ssid: z.string().trim().min(1, 'Network name is required').max(64),
		password: z.string().max(128).default(''),
		encryption: z.enum(['WPA', 'WEP', 'nopass']),
		hidden: z.boolean().default(false)
	}),
	z.object({
		kind: z.literal('vcard'),
		firstName: z.string().trim().min(1, 'First name is required').max(64),
		lastName: z.string().trim().max(64).default(''),
		organization: z.string().trim().max(96).optional(),
		jobTitle: z.string().trim().max(96).optional(),
		phone: z.string().trim().max(32).optional(),
		email: z.string().trim().email('Enter a valid email').max(128).or(z.literal('')).optional(),
		website: z.string().trim().max(256).optional()
	})
]);

const title = z.string().trim().min(1, 'Give this code a name').max(120);

export const createQrSchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('static'),
		title,
		staticContent: staticContentSchema,
		designConfig: designConfigSchema
	}),
	z.object({
		type: z.literal('dynamic'),
		title,
		destinationUrl,
		designConfig: designConfigSchema
	})
]);

export const updateQrSchema = z.object({
	title: title.optional(),
	/** Only meaningful for dynamic codes — this is the phase's core value. */
	destinationUrl: destinationUrl.optional(),
	designConfig: designConfigSchema.optional(),
	/** G1: the only path that may ever deactivate a code. */
	isActive: z.boolean().optional()
});

export type CreateQrInput = z.infer<typeof createQrSchema>;
export type UpdateQrInput = z.infer<typeof updateQrSchema>;

/** Flattens Zod issues into the `{ field: message }` shape the forms render. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
	const out: Record<string, string> = {};
	for (const issue of error.issues) {
		const key = issue.path.join('.') || 'form';
		if (!(key in out)) out[key] = issue.message;
	}
	return out;
}
