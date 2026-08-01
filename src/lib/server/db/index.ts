import dns from 'node:dns';
import net from 'node:net';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import type { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

/**
 * Many home/office networks advertise IPv6 (so DNS returns an AAAA record)
 * but have no real, working IPv6 route to AWS. Node's fetch races IPv4 and
 * IPv6 together ("Happy Eyeballs") and — depending on Node/undici version and
 * exactly how the IPv6 path fails (dead vs. merely slow) — a broken IPv6 route
 * can take the whole request down instead of cleanly falling back, which
 * surfaces from the Neon driver as a bare "fetch failed" on every single call,
 * not just an occasional one. Forcing IPv4 first, and disabling the race
 * entirely, sidesteps that class of failure outright. This has to run before
 * `connect()` below ever calls `neon()`.
 */
dns.setDefaultResultOrder('ipv4first');
net.setDefaultAutoSelectFamily?.(false);

const url = env.DATABASE_URL ?? '';

/**
 * `.env.example` ships with a placeholder connection string. Handing that
 * straight to Neon produces "password authentication failed for user 'user'",
 * which says nothing about the actual problem, so it is treated as "unset".
 */
const PLACEHOLDER = /user:password@|ep-xxx/;

function isUsableNeonUrl(value: string): boolean {
	return value.length > 0 && !PLACEHOLDER.test(value);
}

async function connect(): Promise<NeonHttpDatabase<typeof schema>> {
	if (isUsableNeonUrl(url)) {
		const { neonConfig, neon } = await import('@neondatabase/serverless');
		const { drizzle } = await import('drizzle-orm/neon-http');
		const { retryingFetch } = await import('./neon-fetch');

		// See neon-fetch.ts: works around an intermittent undici keep-alive bug
		// against Neon's HTTP endpoint that otherwise surfaces as a bare
		// "fetch failed" on an otherwise-correct query.
		neonConfig.fetchFunction = retryingFetch;

		return drizzle(neon(url), { schema });
	}

	if (!dev) {
		throw new Error(
			'DATABASE_URL is not set to a real Neon connection string. ' +
				'Copy .env.example to .env and paste the pooled connection string from your Neon project.'
		);
	}

	/**
	 * Development fallback: an embedded Postgres stored in `.pglite/`, so the app
	 * runs end-to-end with no Neon account and no network. It is real Postgres,
	 * migrated from the same `drizzle/` folder as production, so behaviour does
	 * not diverge. Never reached in a production build.
	 */
	const { PGlite } = await import('@electric-sql/pglite');
	const { drizzle } = await import('drizzle-orm/pglite');
	const { migrate } = await import('drizzle-orm/pglite/migrator');

	console.warn(
		'\x1b[33m[db]\x1b[0m DATABASE_URL is unset or still a placeholder — using the local ' +
			'embedded Postgres in .pglite/. Set a real Neon URL in .env before deploying.'
	);

	const client = new PGlite('.pglite');
	const local = drizzle(client, { schema });
	await migrate(local, { migrationsFolder: 'drizzle' });

	// Same Drizzle query surface; the driver difference stops at this module.
	return local as unknown as NeonHttpDatabase<typeof schema>;
}

export const db = await connect();
export { schema };
