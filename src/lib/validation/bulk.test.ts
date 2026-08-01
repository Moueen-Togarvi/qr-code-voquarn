import { describe, expect, it } from 'vitest';
import { MAX_BULK_ROWS, parseBulkCsv } from './bulk';

describe('parseBulkCsv', () => {
	it('parses valid rows of both types', () => {
		const csv = 'title,type,url\nCampaign A,dynamic,https://example.com/a\nCard,static,https://example.com/card';
		const result = parseBulkCsv(csv);

		expect(result.totalRows).toBe(2);
		expect(result.errors).toEqual([]);
		expect(result.valid).toEqual([
			{ title: 'Campaign A', type: 'dynamic', url: 'https://example.com/a' },
			{ title: 'Card', type: 'static', url: 'https://example.com/card' }
		]);
	});

	// Edge case from the plan: an invalid row gets an error, everything else
	// still processes — the whole upload must not fail because of one bad row.
	it('reports a bad row without dropping the good ones', () => {
		const csv = [
			'title,type,url',
			'Good,dynamic,https://example.com/good',
			'Bad,dynamic,not-a-url',
			'AlsoGood,static,https://example.com/also-good'
		].join('\n');
		const result = parseBulkCsv(csv);

		expect(result.valid).toHaveLength(2);
		expect(result.valid.map((r) => r.title)).toEqual(['Good', 'AlsoGood']);
		expect(result.errors).toHaveLength(1);
		expect(result.errors[0]!.row).toBe(3); // header + 1-index + the bad row
	});

	it('rejects an unsafe URL the same way single-code creation does', () => {
		const csv = 'title,type,url\nXSS,dynamic,javascript:alert(1)';
		const result = parseBulkCsv(csv);
		expect(result.valid).toHaveLength(0);
		expect(result.errors).toHaveLength(1);
	});

	it('rejects a row with a missing title', () => {
		const csv = 'title,type,url\n,dynamic,https://example.com';
		const result = parseBulkCsv(csv);
		expect(result.valid).toHaveLength(0);
		expect(result.errors[0]!.message).toMatch(/title/i);
	});

	it('rejects a row with an invalid type', () => {
		const csv = 'title,type,url\nX,wifi,https://example.com';
		const result = parseBulkCsv(csv);
		expect(result.valid).toHaveLength(0);
	});

	it('is case-insensitive and whitespace-tolerant on headers and type', () => {
		const csv = ' Title , TYPE ,URL\nX, Dynamic ,https://example.com';
		const result = parseBulkCsv(csv);
		expect(result.valid).toEqual([{ title: 'X', type: 'dynamic', url: 'https://example.com' }]);
	});

	it('refuses a CSV over the row limit without validating any of it', () => {
		const rows = Array.from({ length: MAX_BULK_ROWS + 1 }, (_, i) => `Row${i},dynamic,https://example.com/${i}`);
		const csv = ['title,type,url', ...rows].join('\n');
		const result = parseBulkCsv(csv);

		expect(result.totalRows).toBe(MAX_BULK_ROWS + 1);
		expect(result.valid).toHaveLength(0);
		expect(result.errors).toHaveLength(1);
		expect(result.errors[0]!.message).toContain(String(MAX_BULK_ROWS));
	});

	it('accepts exactly the row limit', () => {
		const rows = Array.from({ length: MAX_BULK_ROWS }, (_, i) => `Row${i},dynamic,https://example.com/${i}`);
		const csv = ['title,type,url', ...rows].join('\n');
		const result = parseBulkCsv(csv);
		expect(result.valid).toHaveLength(MAX_BULK_ROWS);
	});
});
