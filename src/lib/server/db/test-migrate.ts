import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';

/**
 * Applies every migration in `drizzle/` to a PGlite instance, in filename
 * order (Drizzle's `NNNN_name.sql` numbering is already sort-stable). Shared
 * by every PGlite-backed integration test, so adding a migration is a
 * one-line change to the schema, not an edit to every test file that spins up
 * a database.
 */
export async function applyMigrations(client: PGlite): Promise<void> {
	const files = readdirSync('drizzle')
		.filter((f) => f.endsWith('.sql'))
		.sort();

	for (const file of files) {
		const sql = readFileSync(`drizzle/${file}`, 'utf8');
		for (const statement of sql.split('--> statement-breakpoint')) {
			if (statement.trim()) await client.exec(statement);
		}
	}
}
