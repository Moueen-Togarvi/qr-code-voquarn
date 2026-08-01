import { z } from 'zod';
import Papa from 'papaparse';
import { destinationUrl } from './qr';

/**
 * Below the plan's own stated threshold for needing a background job
 * (500 rows). A single multi-row INSERT for 500 rows executes in well under a
 * second, so staying under this cap means the whole upload can run
 * synchronously in one request — no job queue, no polling UI, no new
 * infrastructure. See README for the full reasoning.
 */
export const MAX_BULK_ROWS = 500;

/**
 * Bulk import only covers URL-based codes — a dynamic destination, or a
 * static code whose entire payload is a URL. WiFi/text/vCard static codes
 * have too many type-specific fields to fit a flat CSV column shape without
 * either a much more complex per-type schema or per-type CSV templates;
 * single-code creation already covers those. `url` is reused for both
 * meanings depending on `type`.
 */
export const bulkRowSchema = z.object({
	title: z.string().trim().min(1, 'Title is required').max(120),
	type: z.enum(['static', 'dynamic'], { message: 'Type must be "static" or "dynamic"' }),
	url: destinationUrl
});

export type BulkRow = z.infer<typeof bulkRowSchema>;

export interface RowError {
	row: number;
	message: string;
}

export interface ParsedBulkCsv {
	valid: BulkRow[];
	errors: RowError[];
	totalRows: number;
}

/**
 * Splits and validates a CSV's rows. Used identically on the client (instant
 * preview before upload) and the server (the authoritative gate) — same
 * parser, same Zod schema, so a row that looks valid in the preview can never
 * silently fail server-side for a parsing-behaviour reason.
 */
export function parseBulkCsv(csvText: string): ParsedBulkCsv {
	const result = Papa.parse<Record<string, string>>(csvText, {
		header: true,
		skipEmptyLines: true,
		transformHeader: (h) => h.trim().toLowerCase()
	});

	const totalRows = result.data.length;
	const valid: BulkRow[] = [];
	const errors: RowError[] = [];

	if (totalRows > MAX_BULK_ROWS) {
		errors.push({
			row: 0,
			message: `This CSV has ${totalRows} rows; the limit per upload is ${MAX_BULK_ROWS}. Split it into smaller files.`
		});
		return { valid, errors, totalRows };
	}

	result.data.forEach((raw, index) => {
		// +2: 1-indexed, plus the header row — matches what a user sees in a spreadsheet.
		const rowNumber = index + 2;
		const parsed = bulkRowSchema.safeParse({
			title: raw.title,
			type: raw.type?.trim().toLowerCase(),
			url: raw.url ?? raw.destination ?? raw.content
		});

		if (parsed.success) {
			valid.push(parsed.data);
		} else {
			errors.push({ row: rowNumber, message: parsed.error.issues[0]?.message ?? 'Invalid row' });
		}
	});

	return { valid, errors, totalRows };
}
