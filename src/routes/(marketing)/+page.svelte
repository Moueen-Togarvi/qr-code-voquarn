<script lang="ts">
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();

	// The six gaps from the build plan, in the order they were prioritised.
	const gaps = $derived([
		{ id: 'G1', key: 'permanent', accent: true },
		{ id: 'G2', key: 'pricing', accent: false },
		{ id: 'G3', key: 'privacy', accent: false },
		{ id: 'G4', key: 'lockin', accent: false },
		{ id: 'G5', key: 'rtl', accent: false },
		{ id: 'G6', key: 'allinone', accent: false }
	] as const);
</script>

<svelte:head>
	<title>Voquarn — QR codes that outlive your print run</title>
	<meta name="description" content={i18n.t('home.hero.subtitle')} />
</svelte:head>

<section class="relative overflow-hidden border-b border-slate-200 bg-white">
	<div class="container-page grid gap-12 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
		<div>
			<span class="badge bg-brand-50 text-brand-700">Phase 1 · Free while we build</span>
			<h1 class="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
				{i18n.t('home.hero.title')}
			</h1>
			<p class="mt-5 max-w-xl text-lg text-slate-600">{i18n.t('home.hero.subtitle')}</p>
			<div class="mt-8 flex flex-wrap gap-3">
				<a href="/qr/new" class="btn-primary px-6 py-3 text-base">{i18n.t('home.hero.cta')}</a>
				<a href="/features" class="btn-secondary px-6 py-3 text-base">
					{i18n.t('home.hero.secondary')}
				</a>
			</div>
		</div>

		<!-- Illustrative scan flow: the one concept a visitor must understand. -->
		<div class="card p-6 sm:p-8">
			<p class="text-sm font-semibold text-slate-500">Dynamic scan flow</p>
			<ol class="mt-4 space-y-3 text-sm">
				{#each ['Someone scans your printed code', 'It opens your short Voquarn link', 'Voquarn looks up the current destination', 'They land wherever you point it today'] as step, index (step)}
					<li class="flex items-start gap-3">
						<span
							class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white"
						>
							{index + 1}
						</span>
						<span class="text-slate-700">{step}</span>
					</li>
				{/each}
			</ol>
			<p class="mt-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
				The printed code never changes. Only the destination does — which is why you never reprint.
			</p>
		</div>
	</div>
</section>

<section class="container-page py-20">
	<h2 class="text-3xl font-bold tracking-tight text-slate-900">{i18n.t('home.types.title')}</h2>
	<div class="mt-8 grid gap-6 md:grid-cols-2">
		<div class="card p-6">
			<h3 class="text-xl font-semibold text-slate-900">{i18n.t('home.types.static.title')}</h3>
			<p class="mt-3 text-slate-600">{i18n.t('home.types.static.body')}</p>
		</div>
		<div class="card border-brand-200 bg-brand-50/40 p-6">
			<h3 class="text-xl font-semibold text-slate-900">{i18n.t('home.types.dynamic.title')}</h3>
			<p class="mt-3 text-slate-600">{i18n.t('home.types.dynamic.body')}</p>
		</div>
	</div>
</section>

<section class="border-y border-slate-200 bg-white py-20">
	<div class="container-page">
		<h2 class="text-3xl font-bold tracking-tight text-slate-900">
			What the other platforms get wrong
		</h2>
		<div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
			{#each gaps as gap (gap.id)}
				<div class="card p-6 {gap.accent ? 'border-brand-300 ring-1 ring-brand-200' : ''}">
					<span class="text-xs font-bold tracking-widest text-brand-600">{gap.id}</span>
					<h3 class="mt-2 text-lg font-semibold text-slate-900">
						{i18n.t(`home.gap.${gap.key}.title` as 'home.gap.permanent.title')}
					</h3>
					<p class="mt-2 text-sm text-slate-600">
						{i18n.t(`home.gap.${gap.key}.body` as 'home.gap.permanent.body')}
					</p>
				</div>
			{/each}
		</div>
	</div>
</section>

<section class="container-page py-20">
	<div class="card bg-slate-900 p-10 text-center">
		<h2 class="text-3xl font-bold tracking-tight text-white">Make your first code now</h2>
		<p class="mx-auto mt-3 max-w-xl text-slate-300">
			No account needed in Phase 1. Create a code, download it, and come back to change where it
			points whenever you want.
		</p>
		<a href="/qr/new" class="btn mt-7 bg-white px-6 py-3 text-base text-slate-900 hover:bg-slate-100">
			{i18n.t('home.hero.cta')}
		</a>
	</div>
</section>
