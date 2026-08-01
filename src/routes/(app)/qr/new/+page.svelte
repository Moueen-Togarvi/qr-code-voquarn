<script lang="ts">
	import { goto } from '$app/navigation';
	import QrPreview from '$lib/components/QrPreview.svelte';
	import DesignPanel from '$lib/components/DesignPanel.svelte';
	import StaticContentFields from '$lib/components/StaticContentFields.svelte';
	import { DEFAULT_DESIGN, type DesignConfig } from '$lib/qr/design';
	import { encodeStaticContent, type StaticContent } from '$lib/qr/payload';
	import { downloadName, shortLink } from '$lib/qr/encode';
	import { useI18n } from '$lib/i18n/context';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const i18n = useI18n();

	let type = $state<'static' | 'dynamic'>('dynamic');
	let title = $state('');
	let destinationUrl = $state('');
	let staticContent = $state<StaticContent>({ kind: 'url', url: '' });
	let design = $state<DesignConfig>({ ...DEFAULT_DESIGN });

	let saving = $state(false);
	let errors = $state<Record<string, string>>({});
	let formError = $state('');

	/**
	 * The preview always shows what will actually be encoded. For a dynamic code
	 * that is our short link — not the destination — so a placeholder slug stands
	 * in until the real one is allocated on save.
	 */
	const PLACEHOLDER_SLUG = 'preview7';

	const previewData = $derived.by(() => {
		if (type === 'dynamic') {
			return shortLink(PLACEHOLDER_SLUG, data.shortDomain);
		}
		try {
			const encoded = encodeStaticContent(staticContent);
			return encoded.trim() ? encoded : '';
		} catch {
			return '';
		}
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		errors = {};
		formError = '';

		const payload =
			type === 'dynamic'
				? { type, title, destinationUrl, designConfig: design }
				: { type, title, staticContent, designConfig: design };

		try {
			const response = await fetch('/api/qr', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(payload)
			});

			if (response.status === 429) {
				formError = i18n.t('error.rateLimited');
				return;
			}
			if (!response.ok) {
				const body = await response.json().catch(() => ({}));
				errors = body.errors ?? {};
				formError = Object.keys(errors).length ? '' : (body.message ?? i18n.t('error.generic'));
				return;
			}

			const { id } = await response.json();
			// Straight to the edit page: that is where the real short link and the
			// downloadable, fully branded code live.
			await goto(`/qr/${id}/edit?created=1`);
		} catch {
			formError = i18n.t('error.generic');
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head><title>{i18n.t('create.title')} — Voquarn</title></svelte:head>

<div class="container-page">
	<h1 class="text-3xl font-bold tracking-tight text-slate-900">{i18n.t('create.title')}</h1>

	<form class="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]" onsubmit={submit}>
		<div class="space-y-6">
			<fieldset class="card p-6">
				<legend class="px-1 text-sm font-semibold text-slate-500">
					{i18n.t('create.type.label')}
				</legend>
				<div class="mt-4 grid gap-3 sm:grid-cols-2">
					{#each [{ value: 'dynamic', title: i18n.t('create.type.dynamic'), hint: i18n.t('create.type.dynamicHint') }, { value: 'static', title: i18n.t('create.type.static'), hint: i18n.t('create.type.staticHint') }] as option (option.value)}
						<label
							class="cursor-pointer rounded-lg border p-4 transition {type === option.value
								? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-300'
								: 'border-slate-300 hover:border-slate-400'}"
						>
							<input
								type="radio"
								name="type"
								class="sr-only"
								value={option.value}
								checked={type === option.value}
								onchange={() => (type = option.value as 'static' | 'dynamic')}
							/>
							<span class="block font-semibold text-slate-900">{option.title}</span>
							<span class="mt-1 block text-sm text-slate-600">{option.hint}</span>
						</label>
					{/each}
				</div>
			</fieldset>

			<div class="card space-y-5 p-6">
				<div>
					<label class="label" for="title">{i18n.t('create.name.label')}</label>
					<input
						id="title"
						class="input"
						bind:value={title}
						placeholder={i18n.t('create.name.placeholder')}
					/>
					{#if errors.title}<p class="field-error">{errors.title}</p>{/if}
				</div>

				{#if type === 'dynamic'}
					<div>
						<label class="label" for="destination">{i18n.t('create.destination.label')}</label>
						<input
							id="destination"
							class="input"
							type="url"
							inputmode="url"
							placeholder="https://example.com/autumn-sale"
							bind:value={destinationUrl}
						/>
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
					<StaticContentFields bind:content={staticContent} {errors} />
				{/if}
			</div>

			<DesignPanel bind:design />

			{#if formError}
				<p class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>
			{/if}

			<div class="flex gap-3">
				<button type="submit" class="btn-primary px-6 py-3" disabled={saving}>
					{saving ? i18n.t('create.saving') : i18n.t('create.submit')}
				</button>
				<a href="/dashboard" class="btn-ghost px-6 py-3">{i18n.t('nav.dashboard')}</a>
			</div>
		</div>

		<div>
			<QrPreview
				data={previewData}
				{design}
				filename={downloadName(title)}
				downloadable={type === 'static'}
				notice={type === 'dynamic'
					? 'Your permanent short link is assigned when you create the code — download it on the next screen.'
					: ''}
			/>
		</div>
	</form>
</div>
