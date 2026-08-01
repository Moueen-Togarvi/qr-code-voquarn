<script lang="ts">
	import QrPreview from '$lib/components/QrPreview.svelte';
	import DesignPanel from '$lib/components/DesignPanel.svelte';
	import { type DesignConfig } from '$lib/qr/design';
	import { encodeStaticContent } from '$lib/qr/payload';
	import { downloadName } from '$lib/qr/encode';
	import { useI18n } from '$lib/i18n/context';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const i18n = useI18n();

	// Seeded once from the loaded row: these are the user's in-progress edits,
	// so they must not be reset by an unrelated invalidation.
	// svelte-ignore state_referenced_locally
	let title = $state(data.code.title);
	// svelte-ignore state_referenced_locally
	let destinationUrl = $state(data.code.destinationUrl ?? '');
	// svelte-ignore state_referenced_locally
	let design = $state<DesignConfig>({ ...data.code.designConfig });
	// svelte-ignore state_referenced_locally
	let isActive = $state(data.code.isActive);

	let saving = $state(false);
	let saved = $state(false);
	let copied = $state(false);
	let errors = $state<Record<string, string>>({});
	let formError = $state('');

	// A dynamic code encodes the short link, so restyling or re-pointing never
	// changes the matrix — the printed code stays valid forever.
	const previewData = $derived(
		data.code.type === 'dynamic'
			? (data.shortLink ?? '')
			: data.code.staticContent
				? encodeStaticContent(data.code.staticContent)
				: ''
	);

	async function save(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		saved = false;
		errors = {};
		formError = '';

		const patch: Record<string, unknown> = { title, designConfig: design, isActive };
		if (data.code.type === 'dynamic') patch.destinationUrl = destinationUrl;

		try {
			const response = await fetch(`/api/qr/${data.code.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(patch)
			});

			if (!response.ok) {
				const body = await response.json().catch(() => ({}));
				errors = body.errors ?? {};
				formError = Object.keys(errors).length ? '' : (body.message ?? i18n.t('error.generic'));
				return;
			}
			saved = true;
		} catch {
			formError = i18n.t('error.generic');
		} finally {
			saving = false;
		}
	}

	async function copyLink() {
		if (!data.shortLink) return;
		await navigator.clipboard.writeText(data.shortLink);
		copied = true;
		setTimeout(() => (copied = false), 1800);
	}
</script>

<svelte:head><title>{i18n.t('edit.title')} — Voquarn</title></svelte:head>

<div class="container-page">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h1 class="text-3xl font-bold tracking-tight text-slate-900">{i18n.t('edit.title')}</h1>
		<a href="/dashboard" class="btn-ghost">{i18n.t('nav.dashboard')}</a>
	</div>

	{#if data.justCreated}
		<p class="mt-5 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
			Your code is live. Download it below — and remember you can change where it points at any
			time without reprinting.
		</p>
	{/if}

	<form class="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]" onsubmit={save}>
		<div class="space-y-6">
			<div class="card space-y-5 p-6">
				<div>
					<label class="label" for="title">{i18n.t('create.name.label')}</label>
					<input id="title" class="input" bind:value={title} />
					{#if errors.title}<p class="field-error">{errors.title}</p>{/if}
				</div>

				{#if data.code.type === 'dynamic'}
					{#if data.shortLink}
						<div>
							<span class="label">{i18n.t('edit.shortLink')}</span>
							<div class="flex items-center gap-2">
								<code
									class="flex-1 truncate rounded-lg bg-slate-100 px-3 py-2.5 font-mono text-sm text-slate-700"
								>
									{data.shortLink}
								</code>
								<button type="button" class="btn-secondary" onclick={copyLink}>
									{copied ? i18n.t('edit.copied') : i18n.t('edit.copy')}
								</button>
							</div>
							<p class="mt-1.5 text-xs text-slate-500">
								This link is permanent. It is never reissued, even if you delete the code.
							</p>
						</div>
					{/if}

					<div>
						<label class="label" for="destination">{i18n.t('create.destination.label')}</label>
						<input id="destination" class="input" type="url" bind:value={destinationUrl} />
						<p class="mt-1.5 text-xs text-slate-500">{i18n.t('create.destination.hint')}</p>
						{#if errors.destinationUrl}<p class="field-error">{errors.destinationUrl}</p>{/if}
					</div>

					{#if data.landingPages.length > 0}
						<div>
							<label class="label" for="landing-page-picker">{i18n.t('edit.landingPage.label')}</label>
							<select
								id="landing-page-picker"
								class="input"
								onchange={(e) => {
									const url = e.currentTarget.value;
									if (url) destinationUrl = url;
									e.currentTarget.value = '';
								}}
							>
								<option value="">{i18n.t('edit.landingPage.choose')}</option>
								{#each data.landingPages as page (page.id)}
									<option value={page.url}>{page.title}</option>
								{/each}
							</select>
							<p class="mt-1.5 text-xs text-slate-500">{i18n.t('edit.landingPage.hint')}</p>
						</div>
					{/if}
				{:else}
					<p class="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
						{i18n.t('edit.staticNote')}
					</p>
				{/if}

				<!-- G1: the only control in the product that can switch a code off. -->
				<label class="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
					<input
						type="checkbox"
						class="mt-0.5 h-4 w-4 rounded border-slate-300"
						bind:checked={isActive}
					/>
					<span>
						<span class="block font-medium text-slate-900">
							{isActive ? i18n.t('dashboard.active') : i18n.t('dashboard.paused')}
						</span>
						<span class="mt-0.5 block text-sm text-slate-600">
							Only you can pause a code. Nothing else — no plan, no expiry, no inactivity — will
							ever switch it off.
						</span>
					</span>
				</label>
			</div>

			<DesignPanel bind:design />

			{#if formError}
				<p class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>
			{/if}

			<div class="flex flex-wrap items-center gap-3">
				<button type="submit" class="btn-primary px-6 py-3" disabled={saving}>
					{saving ? i18n.t('create.saving') : i18n.t('edit.save')}
				</button>
				{#if saved}<span class="text-sm font-medium text-emerald-700">{i18n.t('edit.saved')}</span>{/if}
				<!-- Server-rendered export: works with JavaScript disabled. -->
				<a href="/qr/{data.code.id}/download?format=svg" class="btn-ghost">SVG</a>
				<a href="/qr/{data.code.id}/download?format=png" class="btn-ghost">PNG</a>
			</div>
		</div>

		<div>
			<QrPreview data={previewData} {design} filename={downloadName(title)} />
		</div>
	</form>
</div>
