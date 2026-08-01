<script lang="ts">
	import '../app.css';
	import { setI18nContext } from '$lib/i18n/context';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();

	setI18nContext(() => ({ locale: data.locale, dir: data.dir }));
</script>

{@render children()}
