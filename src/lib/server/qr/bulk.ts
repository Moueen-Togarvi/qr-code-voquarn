import { and, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { qrCodes, type QrCode } from '$lib/server/db/schema';
import { generateUniqueSlugs } from './slug';
import type { BulkRow } from '$lib/validation/bulk';
import type { designConfigSchema } from '$lib/validation/qr';
import type { DesignConfig } from '$lib/qr/design';
import type { z } from 'zod';

/**
 * Inserts an entire validated batch as one multi-row `INSERT ... VALUES (...),
 * (...), ...` statement. Drizzle's `db.transaction()` isn't available on the
 * neon-http driver (it throws "No transactions support"), but a multi-row
 * INSERT is atomic in Postgres on its own — no explicit transaction wrapper
 * needed to get "all rows succeed together, or none do."
 *
 * By the time rows reach this function they are already Zod-validated
 * (`parseBulkCsv`); "partial failure" in the product sense — some CSV rows
 * had bad data — happened at that validation step, not here. This insert is
 * for the rows that passed.
 */
export async function createBulkCodes(
	rows: BulkRow[],
	ownerToken: string,
	designConfig: z.infer<typeof designConfigSchema>
): Promise<QrCode[]> {
	if (rows.length === 0) return [];

	const dynamicCount = rows.filter((r) => r.type === 'dynamic').length;
	const slugs = dynamicCount > 0 ? await generateUniqueSlugs(dynamicCount) : [];
	let slugIndex = 0;

	const values = rows.map((row) => {
		const base = { ownerToken, title: row.title, designConfig: designConfig as DesignConfig, userId: null };
		return row.type === 'dynamic'
			? {
					...base,
					type: 'dynamic' as const,
					shortSlug: slugs[slugIndex++],
					destinationUrl: row.url
				}
			: {
					...base,
					type: 'static' as const,
					staticContent: { kind: 'url' as const, url: row.url }
				};
	});

	return db.insert(qrCodes).values(values).returning();
}

/**
 * For the ZIP export step: a batch of ids the client remembers from the just
 * -created report (or a selection made on the dashboard). Any id that isn't
 * both owned and alive is silently excluded rather than erroring — the same
 * "wrong owner gets nothing, not a 403" posture as everywhere else, and it
 * means a stale id (the code was deleted in another tab) just quietly drops
 * out of the zip instead of failing the whole export.
 */
export async function getOwnedCodesByIds(ids: string[], ownerToken: string | null): Promise<QrCode[]> {
	if (!ownerToken || ids.length === 0) return [];

	return db
		.select()
		.from(qrCodes)
		.where(and(inArray(qrCodes.id, ids), eq(qrCodes.ownerToken, ownerToken), isNull(qrCodes.deletedAt)));
}
