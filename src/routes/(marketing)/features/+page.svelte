<script lang="ts">
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();

	const features = [
		'static',
		'dynamic',
		'design',
		'export',
		'preview',
		'logging'
	] as const;
</script>

<svelte:head><title>Features — Voquarn</title></svelte:head>

<section class="container-page py-20">
	<h1 class="text-4xl font-bold tracking-tight text-slate-900">{i18n.t('features.title')}</h1>
	<p class="mt-3 text-lg text-slate-600">{i18n.t('features.subtitle')}</p>

	<div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
		{#each features as feature (feature)}
			<div class="card p-6">
				<h2 class="text-lg font-semibold text-slate-900">
					{i18n.t(`features.${feature}.title` as 'features.static.title')}
				</h2>
				<p class="mt-2 text-sm text-slate-600">
					{i18n.t(`features.${feature}.body` as 'features.static.body')}
				</p>
			</div>
		{/each}
	</div>

	<div class="mt-16 grid gap-6 md:grid-cols-2">
		<div class="card p-8">
			<h2 class="text-2xl font-semibold text-slate-900">{i18n.t('home.types.static.title')}</h2>
			<p class="mt-3 text-slate-600">{i18n.t('home.types.static.body')}</p>
			<ul class="mt-5 space-y-2 text-sm text-slate-700">
				{#each ['Link', 'Plain text', 'WiFi network', 'vCard contact'] as item (item)}
					<li class="flex items-center gap-2">
						<span class="h-1.5 w-1.5 rounded-full bg-brand-600"></span>{item}
					</li>
				{/each}
			</ul>
		</div>
		<div class="card border-brand-200 bg-brand-50/40 p-8">
			<h2 class="text-2xl font-semibold text-slate-900">{i18n.t('home.types.dynamic.title')}</h2>
			<p class="mt-3 text-slate-600">{i18n.t('home.types.dynamic.body')}</p>
			<ul class="mt-5 space-y-2 text-sm text-slate-700">
				{#each ['Edit the destination any time', 'Pause and resume — only you can', 'Private scan logging from day one', 'Short link never reused'] as item (item)}
					<li class="flex items-center gap-2">
						<span class="h-1.5 w-1.5 rounded-full bg-brand-600"></span>{item}
					</li>
				{/each}
			</ul>
		</div>
	</div>

	<div class="mt-10 card border-amber-200 bg-amber-50 p-6">
		<h2 class="text-lg font-semibold text-slate-900">Coming in later phases</h2>
		<p class="mt-2 text-sm text-slate-700">
			Accounts, monthly billing, the full analytics dashboard, landing pages, teams, bulk CSV import
			and the complete Urdu/Arabic rollout. The architecture already accounts for all of them — none
			of it will require rebuilding what you create today.
		</p>
	</div>
</section>
