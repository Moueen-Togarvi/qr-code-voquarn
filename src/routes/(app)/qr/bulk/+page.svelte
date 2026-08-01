<script lang="ts">
	import DesignPanel from '$lib/components/DesignPanel.svelte';
	import { DEFAULT_DESIGN, type DesignConfig } from '$lib/qr/design';
	import { MAX_BULK_ROWS, parseBulkCsv, type RowError } from '$lib/validation/bulk';
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();

	let design = $state<DesignConfig>({ ...DEFAULT_DESIGN });
	let csvText = $state('');
	let fileName = $state('');

	// Instant, client-side preview — the same parser and schema the server
	// re-validates with, so nothing shown here can silently pass here and fail
	// on submit for a parsing-behaviour reason.
	const preview = $derived(csvText ? parseBulkCsv(csvText) : null);

	let submitting = $state(false);
	let formError = $state('');
	let result = $state<{
		totalRows: number;
		createdCount: number;
		errorCount: number;
		errors: RowError[];
		created: { id: string; title: string; type: string; shortSlug: string | null }[];
	} | null>(null);

	async function onFileChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		fileName = file.name;
		csvText = await file.text();
		result = null;
	}

	async function submit() {
		if (!preview || preview.valid.length === 0) return;
		submitting = true;
		formError = '';
		result = null;

		try {
			const response = await fetch('/api/qr/bulk', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ csv: csvText, designConfig: design })
			});

			if (response.status === 429) {
				formError = i18n.t('error.rateLimited');
				return;
			}
			if (!response.ok) {
				const body = await response.json().catch(() => ({}));
				formError = body.message ?? i18n.t('error.generic');
				return;
			}

			result = await response.json();
		} catch {
			formError = i18n.t('error.generic');
		} finally {
			submitting = false;
		}
	}

	let exporting = $state(false);

	async function downloadZip(format: 'svg' | 'png') {
		if (!result || result.created.length === 0) return;
		exporting = true;
		try {
			const response = await fetch('/api/qr/bulk/export', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ ids: result.created.map((c) => c.id), format })
			});
			if (!response.ok) return;

			const blob = await response.blob();
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = 'voquarn-qr-codes.zip';
			a.click();
			URL.revokeObjectURL(url);
		} finally {
			exporting = false;
		}
	}

	const SAMPLE_CSV = 'title,type,url\nAutumn flyer,dynamic,https://example.com/autumn\nBusiness card,static,https://example.com/card';
</script>

<svelte:head><title>{i18n.t('bulk.title')} — Voquarn</title></svelte:head>

<div class="container-page">
	<h1 class="text-3xl font-bold tracking-tight text-slate-900">{i18n.t('bulk.title')}</h1>
	<p class="mt-1 text-sm text-slate-500">{i18n.t('bulk.subtitle', { limit: MAX_BULK_ROWS })}</p>

	<div class="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
		<div class="space-y-6">
			<div class="card space-y-4 p-6">
				<div>
					<label class="label" for="csv-file">{i18n.t('bulk.upload.label')}</label>
					<input id="csv-file" type="file" accept=".csv,text/csv" onchange={onFileChange} class="input" />
					<p class="mt-1.5 text-xs text-slate-500">{i18n.t('bulk.upload.columns')}</p>
				</div>

				<details class="text-sm text-slate-600">
					<summary class="cursor-pointer font-medium text-slate-700">{i18n.t('bulk.upload.sample')}</summary>
					<pre class="mt-2 overflow-x-auto rounded-lg bg-slate-100 p-3 text-xs">{SAMPLE_CSV}</pre>
				</details>

				{#if preview}
					<div class="rounded-lg border border-slate-200 p-4">
						<p class="text-sm text-slate-700">
							<span class="font-medium">{fileName || i18n.t('bulk.upload.pasted')}</span>
							— {i18n.t('bulk.preview.summary', {
								total: preview.totalRows,
								valid: preview.valid.length,
								invalid: preview.errors.length
							})}
						</p>
						{#if preview.errors.length > 0}
							<ul class="mt-3 max-h-48 space-y-1 overflow-y-auto text-sm text-red-700">
								{#each preview.errors as e (e.row + e.message)}
									<li>{i18n.t('bulk.preview.rowError', { row: e.row, message: e.message })}</li>
								{/each}
							</ul>
						{/if}
					</div>
				{/if}
			</div>

			<DesignPanel bind:design />

			{#if formError}
				<p class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>
			{/if}

			<button
				type="button"
				class="btn-primary px-6 py-3"
				disabled={!preview || preview.valid.length === 0 || submitting}
				onclick={submit}
			>
				{submitting
					? i18n.t('create.saving')
					: i18n.t('bulk.submit', { count: preview?.valid.length ?? 0 })}
			</button>

			{#if result}
				<div class="card space-y-3 p-6">
					<h2 class="text-lg font-semibold text-slate-900">{i18n.t('bulk.result.title')}</h2>
					<p class="text-slate-700">
						{i18n.t('bulk.result.summary', { created: result.createdCount, failed: result.errorCount })}
					</p>

					{#if result.errors.length > 0}
						<ul class="max-h-48 space-y-1 overflow-y-auto text-sm text-red-700">
							{#each result.errors as e (e.row + e.message)}
								<li>{i18n.t('bulk.preview.rowError', { row: e.row, message: e.message })}</li>
							{/each}
						</ul>
					{/if}

					{#if result.createdCount > 0}
						<div class="flex flex-wrap gap-2">
							<button type="button" class="btn-secondary" disabled={exporting} onclick={() => downloadZip('svg')}>
								{i18n.t('bulk.download.zipSvg')}
							</button>
							<button type="button" class="btn-secondary" disabled={exporting} onclick={() => downloadZip('png')}>
								{i18n.t('bulk.download.zipPng')}
							</button>
							<a href="/dashboard" class="btn-ghost">{i18n.t('nav.dashboard')}</a>
						</div>
					{/if}
				</div>
			{/if}
		</div>

		<div class="card p-6">
			<h2 class="text-sm font-semibold text-slate-500">{i18n.t('bulk.help.title')}</h2>
			<ul class="mt-3 space-y-2 text-sm text-slate-600">
				<li>{i18n.t('bulk.help.columns')}</li>
				<li>{i18n.t('bulk.help.type')}</li>
				<li>{i18n.t('bulk.help.design')}</li>
				<li>{i18n.t('bulk.help.scope')}</li>
			</ul>
		</div>
	</div>
</div>
