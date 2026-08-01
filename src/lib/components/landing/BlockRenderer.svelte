<script lang="ts">
	import type { BlockContent } from '$lib/landing/block';
	import type { LandingTheme } from '$lib/landing/theme';
	import { embedUrl } from '$lib/landing/video';

	let { block, theme }: { block: BlockContent; theme: LandingTheme } = $props();

	const headingSize: Record<'h1' | 'h2' | 'h3', string> = {
		h1: 'text-3xl font-bold',
		h2: 'text-2xl font-bold',
		h3: 'text-xl font-semibold'
	};
</script>

<!--
	Every field rendered here is user-supplied and shown on a public page —
	plain `{}` interpolation only, everywhere. Never `{@html ...}`; Svelte's
	default interpolation auto-escapes, which is the entire XSS defence for
	this component.
-->
{#if block.type === 'heading'}
	<svelte:element this={block.level} class={headingSize[block.level]} style="color: {theme.foreground}">
		{block.text}
	</svelte:element>
{:else if block.type === 'text'}
	<p class="whitespace-pre-wrap" style="color: {theme.foreground}">{block.text}</p>
{:else if block.type === 'image'}
	<img src={block.src} alt={block.alt} class="w-full rounded-lg object-cover" />
{:else if block.type === 'button'}
	<a
		href={block.url}
		target="_blank"
		rel="noopener noreferrer"
		class="block w-full rounded-lg px-5 py-3 text-center font-semibold text-white"
		style="background-color: {theme.accent}"
	>
		{block.label}
	</a>
{:else if block.type === 'links'}
	<div class="space-y-3">
		{#each block.items as item, i (i)}
			<a
				href={item.url}
				target="_blank"
				rel="noopener noreferrer"
				class="block w-full rounded-lg border px-5 py-3 text-center font-medium"
				style="border-color: {theme.accent}; color: {theme.foreground}"
			>
				{item.label}
			</a>
		{/each}
	</div>
{:else if block.type === 'social'}
	<div class="flex flex-wrap justify-center gap-3">
		{#each block.items as item, i (i)}
			<a
				href={item.url}
				target="_blank"
				rel="noopener noreferrer"
				class="rounded-full border px-4 py-2 text-sm font-medium capitalize"
				style="border-color: {theme.accent}; color: {theme.foreground}"
			>
				{item.platform}
			</a>
		{/each}
	</div>
{:else if block.type === 'video'}
	<div class="aspect-video w-full overflow-hidden rounded-lg bg-black">
		<iframe
			src={embedUrl(block)}
			title="Embedded video"
			class="h-full w-full"
			allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
			allowfullscreen
			sandbox="allow-scripts allow-same-origin allow-presentation"
		></iframe>
	</div>
{/if}
