<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { useI18n } from '$lib/i18n/context';
	import { DEFAULT_THEME } from '$lib/landing/theme';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const i18n = useI18n();

	const formatDate = (iso: string) =>
		new Intl.DateTimeFormat(data.locale, { dateStyle: 'medium' }).format(new Date(iso));

	let creating = $state(false);

	async function createPage() {
		creating = true;
		try {
			const response = await fetch('/api/landing', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ title: i18n.t('landing.untitled'), themeConfig: DEFAULT_THEME })
			});
			if (!response.ok) return;
			const { id } = await response.json();
			await goto(`/landing/${id}/edit`);
		} finally {
			creating = false;
		}
	}
</script>

<svelte:head><title>{i18n.t('landing.title')} — Voquarn</title></svelte:head>

<div class="container-page">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-3xl font-bold tracking-tight text-slate-900">{i18n.t('landing.title')}</h1>
			<p class="mt-1 text-sm text-slate-500">{i18n.t('landing.subtitle')}</p>
		</div>
		<button type="button" class="btn-primary" disabled={creating} onclick={createPage}>
			{i18n.t('landing.create')}
		</button>
	</div>

	{#if data.items.length === 0}
		<div class="card mt-10 p-12 text-center">
			<h2 class="text-lg font-semibold text-slate-900">{i18n.t('landing.empty.title')}</h2>
			<p class="mx-auto mt-2 max-w-sm text-slate-600">{i18n.t('landing.empty.body')}</p>
			<button type="button" class="btn-primary mt-6" disabled={creating} onclick={createPage}>
				{i18n.t('landing.create')}
			</button>
		</div>
	{:else}
		<ul class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.items as item (item.id)}
				<li class="card flex flex-col p-5">
					<div class="flex flex-wrap items-center gap-2">
						<span class="badge {item.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}">
							{item.isPublished ? i18n.t('landing.published') : i18n.t('landing.draft')}
						</span>
						<span class="text-xs text-slate-500">
							{i18n.t('landing.blockCount', { count: item.blockCount })}
						</span>
					</div>
					<h2 class="mt-2 truncate font-semibold text-slate-900" title={item.title}>{item.title}</h2>
					<p class="mt-0.5 text-xs text-slate-500">{i18n.t('dashboard.created', { date: formatDate(item.createdAt) })}</p>
					{#if item.isPublished}
						<p class="mt-2 truncate font-mono text-xs text-brand-700">/p/{item.slug}</p>
					{/if}

					<div class="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
						<a href="/landing/{item.id}/edit" class="btn-secondary px-3 py-1.5 text-xs">{i18n.t('landing.edit')}</a>
						{#if item.isPublished}
							<a href="/p/{item.slug}" target="_blank" rel="noopener noreferrer" class="btn-ghost px-3 py-1.5 text-xs">
								{i18n.t('landing.view')}
							</a>
						{/if}

						<form method="POST" action="?/togglePublish" use:enhance class="ms-auto">
							<input type="hidden" name="id" value={item.id} />
							<input type="hidden" name="isPublished" value={String(!item.isPublished)} />
							<button type="submit" class="btn-ghost px-3 py-1.5 text-xs">
								{item.isPublished ? i18n.t('landing.unpublish') : i18n.t('landing.publish')}
							</button>
						</form>

						<form
							method="POST"
							action="?/remove"
							use:enhance={({ cancel }) => {
								if (!confirm(i18n.t('landing.confirmDelete'))) cancel();
							}}
						>
							<input type="hidden" name="id" value={item.id} />
							<button type="submit" class="btn-danger px-3 py-1.5 text-xs">{i18n.t('dashboard.delete')}</button>
						</form>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>
