<script lang="ts">
	import BlockRenderer from '$lib/components/landing/BlockRenderer.svelte';
	import type { BlockContent } from '$lib/landing/block';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const FONT_STACK: Record<string, string> = {
		sans: "ui-sans-serif, system-ui, 'Segoe UI', sans-serif",
		serif: "Georgia, 'Times New Roman', serif",
		mono: "ui-monospace, 'SF Mono', Menlo, monospace"
	};

	// A short, generic description beats an empty one for link previews —
	// pulled from the first text-bearing block rather than a dedicated field,
	// since landing pages don't have a separate meta-description column.
	const description = $derived.by(() => {
		for (const block of data.blocks) {
			const content = block.content as BlockContent;
			if (content.type === 'heading' || content.type === 'text') {
				return content.text.slice(0, 160);
			}
		}
		return data.page.title;
	});
</script>

<svelte:head>
	<title>{data.page.title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={data.page.title} />
	<meta property="og:description" content={description} />
	<meta property="og:type" content="website" />
	{#if data.page.themeConfig.logo}<meta property="og:image" content={data.page.themeConfig.logo} />{/if}
</svelte:head>

<div
	class="min-h-screen"
	style="background-color: {data.page.themeConfig.background}; font-family: {FONT_STACK[
		data.page.themeConfig.font
	]}"
>
	<main class="mx-auto flex max-w-md flex-col gap-6 px-5 py-12">
		{#if data.page.themeConfig.logo}
			<img src={data.page.themeConfig.logo} alt="" class="mx-auto h-16 w-16 rounded-full object-cover" />
		{/if}

		{#each data.blocks as block (block.id)}
			<BlockRenderer block={block.content as BlockContent} theme={data.page.themeConfig} />
		{/each}
	</main>

	<footer class="pb-8 text-center">
		<a
			href="/"
			class="text-xs opacity-60 transition hover:opacity-100"
			style="color: {data.page.themeConfig.foreground}"
		>
			Made with Voquarn
		</a>
	</footer>
</div>
