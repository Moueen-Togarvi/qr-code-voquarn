<script lang="ts">
	import SiteHeader from '$lib/components/SiteHeader.svelte';
	import SiteFooter from '$lib/components/SiteFooter.svelte';

	let { children }: { children: import('svelte').Snippet } = $props();
</script>

<div class="flex min-h-screen flex-col">
	<SiteHeader />
	<main class="flex-1 py-10">{@render children()}</main>
	<SiteFooter />
</div>
