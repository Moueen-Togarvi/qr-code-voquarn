<script lang="ts">
	import { onMount } from 'svelte';
	import { isScannable, type DesignConfig } from '$lib/qr/design';
	import { useI18n } from '$lib/i18n/context';

	let {
		data,
		design,
		filename = 'voquarn-qr',
		size = 280,
		/**
		 * A dynamic code has no short link until it is saved, so downloading
		 * before then would hand the user a QR pointing at a placeholder slug.
		 */
		downloadable = true,
		notice = ''
	}: {
		data: string;
		design: DesignConfig;
		filename?: string;
		size?: number;
		downloadable?: boolean;
		notice?: string;
	} = $props();

	const i18n = useI18n();

	let host = $state<HTMLDivElement | null>(null);
	// `qr-code-styling` touches document/canvas at construction time, so it is
	// imported lazily in the browser rather than at module scope.
	let renderer = $state<import('qr-code-styling').default | null>(null);
	let lib = $state<typeof import('$lib/qr/render.client') | null>(null);

	const scannable = $derived(isScannable(design));

	onMount(async () => {
		lib = await import('$lib/qr/render.client');
	});

	$effect(() => {
		if (!lib || !host || !data) return;

		if (!renderer) {
			renderer = lib.createRenderer(data, design, size);
			renderer.append(host);
		} else {
			lib.updateRenderer(renderer, data, design, size);
		}
	});

	async function save(extension: 'svg' | 'png') {
		if (!lib || !data) return;
		await lib.download(data, design, extension, filename);
	}
</script>

<div class="card sticky top-24 p-6">
	<h2 class="text-sm font-semibold text-slate-500">{i18n.t('preview.title')}</h2>

	<div class="mt-4 flex min-h-[300px] items-center justify-center rounded-lg bg-slate-50 p-4">
		{#if data}
			<div bind:this={host} class="[&>svg]:h-auto [&>svg]:max-w-full"></div>
		{:else}
			<p class="max-w-[200px] text-center text-sm text-slate-400">{i18n.t('preview.empty')}</p>
		{/if}
	</div>

	{#if data && !scannable}
		<p class="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
			{i18n.t('design.contrastWarning')}
		</p>
	{/if}

	{#if design.logo}
		<p class="mt-3 text-xs text-slate-500">{i18n.t('design.logoNote')}</p>
	{/if}

	{#if notice}
		<p class="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">{notice}</p>
	{/if}

	{#if downloadable}
		<div class="mt-5 grid grid-cols-2 gap-2">
			<button type="button" class="btn-secondary" disabled={!data} onclick={() => save('svg')}>
				{i18n.t('preview.downloadSvg')}
			</button>
			<button type="button" class="btn-secondary" disabled={!data} onclick={() => save('png')}>
				{i18n.t('preview.downloadPng')}
			</button>
		</div>
	{/if}
</div>
