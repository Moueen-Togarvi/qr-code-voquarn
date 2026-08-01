import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
	it('produces a plain header + rows document', () => {
		expect(toCsv(['a', 'b'], [['1', '2']])).toBe('a,b\r\n1,2');
	});

	it('quotes fields containing commas, quotes or newlines', () => {
		const csv = toCsv(['title'], [['Buy one, get one']]);
		expect(csv).toBe('title\r\n"Buy one, get one"');
	});

	it('doubles up embedded quotes', () => {
		const csv = toCsv(['title'], [['Say "hi"']]);
		expect(csv).toBe('title\r\n"Say ""hi"""');
	});

	it('renders null/undefined as an empty field, not the string "null"', () => {
		const csv = toCsv(['a', 'b'], [[null, undefined]]);
		expect(csv).toBe('a,b\r\n,');
	});

	// A referrer or user-agent-derived value could contain a bare newline;
	// without quoting it would silently split into two CSV rows.
	it('quotes a field containing a newline', () => {
		const csv = toCsv(['note'], [['line one\nline two']]);
		expect(csv).toBe('note\r\n"line one\nline two"');
	});
});
