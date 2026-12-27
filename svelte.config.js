import node from '@sveltejs/adapter-node';
import vercel from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		// Vercel sets VERCEL during builds; everywhere else keeps the plain Node server
		adapter: process.env.VERCEL ? vercel({ runtime: 'nodejs22.x', regions: ['fra1'] }) : node(),
		alias: {
			$components: 'src/lib/components'
		}
	}
};

export default config;
