/** RFC 4180 field escaping: quote whenever the value could be misread otherwise. */
function csvField(value: string): string {
	if (/[",\n\r]/.test(value)) {
		return `"${value.replace(/"/g, '""')}"`;
	}
	return value;
}

/**
 * Turns rows of plain values into a CSV document. `undefined`/`null` become
 * an empty field rather than the literal string "null" — a CSV a user opens
 * in a spreadsheet should never show that.
 */
export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
	const lines = [headers.map(csvField).join(',')];
	for (const row of rows) {
		lines.push(row.map((cell) => csvField(cell === null || cell === undefined ? '' : String(cell))).join(','));
	}
	// CRLF is the RFC 4180 line ending; some spreadsheet importers are picky about it.
	return lines.join('\r\n');
}
