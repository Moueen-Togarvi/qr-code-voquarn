<script lang="ts">
	import { enhance } from '$app/forms';
	import { useI18n } from '$lib/i18n/context';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const i18n = useI18n();

	const formatDate = (iso: string) =>
		new Intl.DateTimeFormat(data.locale, { dateStyle: 'medium' }).format(new Date(iso));
</script>

<svelte:head><title>{i18n.t('dashboard.title')} — Voquarn</title></svelte:head>

<div class="container-page">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div>
			<h1 class="text-3xl font-bold tracking-tight text-slate-900">{i18n.t('dashboard.title')}</h1>
			<p class="mt-1 text-sm text-slate-500">
				{data.items.length === 1
					? i18n.t('dashboard.subtitle', { count: data.items.length })
					: i18n.t('dashboard.subtitle.plural', { count: data.items.length })}
			</p>
		</div>
		<div class="flex gap-2">
			<a href="/landing" class="btn-secondary">{i18n.t('landing.title')}</a>
			<a href="/qr/bulk" class="btn-secondary">{i18n.t('bulk.title')}</a>
			<a href="/qr/new" class="btn-primary">{i18n.t('dashboard.create')}</a>
		</div>
	</div>

	{#if data.items.length === 0}
		<div class="card mt-10 p-12 text-center">
			<h2 class="text-lg font-semibold text-slate-900">{i18n.t('dashboard.empty.title')}</h2>
			<p class="mx-auto mt-2 max-w-sm text-slate-600">{i18n.t('dashboard.empty.body')}</p>
			<a href="/qr/new" class="btn-primary mt-6">{i18n.t('dashboard.create')}</a>
		</div>
	{:else}
		<ul class="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
			{#each data.items as item (item.id)}
				<li class="card flex flex-col p-5">
					<div class="flex items-start gap-4">
						<img
							src={item.thumbnail}
							alt=""
							width="88"
							height="88"
							class="h-22 w-22 shrink-0 rounded-lg border border-slate-200"
							class:opacity-40={!item.isActive}
						/>
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<span class="badge {item.type === 'dynamic' ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-600'}">
									{item.type === 'dynamic'
										? i18n.t('home.types.dynamic.title')
										: i18n.t('home.types.static.title')}
								</span>
								<span class="badge {item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">
									{item.isActive ? i18n.t('dashboard.active') : i18n.t('dashboard.paused')}
								</span>
							</div>
							<h2 class="mt-2 truncate font-semibold text-slate-900" title={item.title}>
								{item.title}
							</h2>
							<p class="mt-0.5 text-xs text-slate-500">
								{i18n.t('dashboard.created', { date: formatDate(item.createdAt) })}
								· {i18n.t('dashboard.scans', { count: item.scanCount })}
							</p>
						</div>
					</div>

					{#if item.destination}
						<p class="mt-4 truncate text-sm text-slate-600" title={item.destination}>
							<span class="font-medium text-slate-500">{i18n.t('dashboard.destination')}:</span>
							{item.destination}
						</p>
					{/if}
					{#if item.shortLink}
						<p class="mt-1 truncate font-mono text-xs text-brand-700">{item.shortLink}</p>
					{/if}

					<div class="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
						<a href="/qr/{item.id}/edit" class="btn-secondary px-3 py-1.5 text-xs">
							{i18n.t('dashboard.edit')}
						</a>
						<a href="/analytics/{item.id}" class="btn-secondary px-3 py-1.5 text-xs">
							{i18n.t('nav.analytics')}
						</a>
						<a href="/qr/{item.id}/download?format=svg" class="btn-ghost px-3 py-1.5 text-xs">
							SVG
						</a>
						<a href="/qr/{item.id}/download?format=png" class="btn-ghost px-3 py-1.5 text-xs">
							PNG
						</a>

						<!--
							Plain form posts, so pause/delete keep working with JavaScript off.
							`enhance` just removes the full page reload when it is on.
						-->
						<form method="POST" action="?/toggle" use:enhance class="ms-auto">
							<input type="hidden" name="id" value={item.id} />
							<input type="hidden" name="isActive" value={String(!item.isActive)} />
							<button type="submit" class="btn-ghost px-3 py-1.5 text-xs">
								{item.isActive ? i18n.t('dashboard.pause') : i18n.t('dashboard.resume')}
							</button>
						</form>

						<form
							method="POST"
							action="?/remove"
							use:enhance={({ cancel }) => {
								if (!confirm(i18n.t('dashboard.confirmDelete'))) cancel();
							}}
						>
							<input type="hidden" name="id" value={item.id} />
							<button type="submit" class="btn-danger px-3 py-1.5 text-xs">
								{i18n.t('dashboard.delete')}
							</button>
						</form>
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</div>
