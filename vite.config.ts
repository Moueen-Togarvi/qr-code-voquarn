import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}'],
		// PGlite boots a WASM Postgres, which takes longer than the default hook
		// budget on a cold start.
		hookTimeout: 60_000,
		testTimeout: 30_000,
		// Each PGlite-backed integration test file boots its own in-memory WASM
		// Postgres. Several of those booting at once is CPU/memory-heavy enough
		// to blow the hook timeout on constrained hardware — capping how many
		// test files run concurrently trades wall-clock time for reliability.
		fileParallelism: false
	}
});
