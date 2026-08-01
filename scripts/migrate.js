/**
 * Applies `drizzle/` migrations over Neon's HTTP driver.
 *
 * `drizzle-kit migrate` connects over WebSockets, which is blocked on some
 * networks (and unavailable in a few serverless runtimes). This does the same
 * work over plain HTTPS — the same transport the app uses — and writes the same
 * `__drizzle_migrations` bookkeeping, so the two stay interchangeable.
 *
 *   node --env-file=.env scripts/migrate.js
 */
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';

const url = process.env.DATABASE_URL;
if (!url) {
	console.error('DATABASE_URL is not set. Pass it via --env-file=.env or the environment.');
	process.exit(1);
}

const db = drizzle(neon(url));

try {
	await migrate(db, { migrationsFolder: 'drizzle' });
	console.log('✔ migrations applied');
} catch (cause) {
	console.error('✖ migration failed:', cause instanceof Error ? cause.message : cause);
	process.exit(1);
}
