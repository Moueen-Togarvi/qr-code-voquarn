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
		testTimeout: 30_000
	}
});
