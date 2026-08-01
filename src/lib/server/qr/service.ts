import { and, count, desc, eq, isNull } from 'drizzle-orm';
import { error } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { qrCodes, qrScans, type QrCode } from '$lib/server/db/schema';
import { generateUniqueSlug } from './slug';
import type { CreateQrInput, UpdateQrInput } from '$lib/validation/qr';
import type { DesignConfig } from '$lib/qr/design';
import type { StaticContent } from '$lib/qr/payload';

export interface QrCodeWithScans extends QrCode {
	scanCount: number;
}

/** Soft-deleted rows are invisible everywhere except the unique slug index. */
const alive = isNull(qrCodes.deletedAt);

export async function listCodes(ownerToken: string | null): Promise<QrCodeWithScans[]> {
	if (!ownerToken) return [];

	const rows = await db
		.select({ code: qrCodes, scanCount: count(qrScans.id) })
		.from(qrCodes)
		.leftJoin(qrScans, eq(qrScans.qrCodeId, qrCodes.id))
		.where(and(eq(qrCodes.ownerToken, ownerToken), alive))
		.groupBy(qrCodes.id)
		.orderBy(desc(qrCodes.createdAt));

	return rows.map((row) => ({ ...row.code, scanCount: Number(row.scanCount) }));
}

/**
 * Every mutation and every edit-page load goes through here. Ownership is
 * checked in the query itself rather than after the fetch, so there is no path
 * that reads a row first and forgets to compare tokens.
 *
 * A wrong owner gets 404, not 403 — otherwise the response confirms that a
 * given id exists, which is a free enumeration oracle.
 */
export async function getOwnedCode(id: string, ownerToken: string | null): Promise<QrCode> {
	if (!ownerToken) error(404, 'Not found');

	const [row] = await db
		.select()
		.from(qrCodes)
		.where(and(eq(qrCodes.id, id), eq(qrCodes.ownerToken, ownerToken), alive))
		.limit(1);

	if (!row) error(404, 'Not found');
	return row;
}

export async function createCode(input: CreateQrInput, ownerToken: string): Promise<QrCode> {
	const base = {
		ownerToken,
		title: input.title,
		designConfig: input.designConfig as DesignConfig,
		// userId stays null through Phase 1; the Auth Phase backfills it.
		userId: null
	};

	const values =
		input.type === 'dynamic'
			? {
					...base,
					type: 'dynamic' as const,
					shortSlug: await generateUniqueSlug(),
					destinationUrl: input.destinationUrl
				}
			: {
					...base,
					type: 'static' as const,
					staticContent: input.staticContent as StaticContent
				};

	const [row] = await db.insert(qrCodes).values(values).returning();
	return row!;
}

export async function updateCode(
	id: string,
	ownerToken: string | null,
	patch: UpdateQrInput
): Promise<QrCode> {
	const existing = await getOwnedCode(id, ownerToken);

	// A static code's payload is baked into the printed image; re-pointing it
	// server-side would silently desync the row from every code already out
	// there. Only styling and the label are editable.
	const destinationUrl =
		existing.type === 'dynamic' && patch.destinationUrl !== undefined
			? patch.destinationUrl
			: existing.destinationUrl;

	const [row] = await db
		.update(qrCodes)
		.set({
			title: patch.title ?? existing.title,
			destinationUrl,
			designConfig: (patch.designConfig as DesignConfig) ?? existing.designConfig,
			// G1: this is the only assignment to isActive in the codebase, and it
			// can only ever come from an explicit request by the owner.
			isActive: patch.isActive ?? existing.isActive,
			updatedAt: new Date()
		})
		.where(eq(qrCodes.id, existing.id))
		.returning();

	return row!;
}

/**
 * Soft delete. A hard delete would free the slug for reuse, and a reused slug
 * means a code printed on someone's packaging could one day resolve to a
 * stranger's destination. The row stays, the unique index stays, the slug is
 * burned forever.
 */
export async function deleteCode(id: string, ownerToken: string | null): Promise<void> {
	const existing = await getOwnedCode(id, ownerToken);
	await db
		.update(qrCodes)
		.set({ deletedAt: new Date(), updatedAt: new Date() })
		.where(eq(qrCodes.id, existing.id));
}
