<script lang="ts">
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();

	const included = [
		'Unlimited static codes',
		'Unlimited dynamic codes',
		'Editable destinations',
		'Branded colours, logo and shapes',
		'SVG and PNG export',
		'Private scan logging'
	];
</script>

<svelte:head><title>Pricing — Voquarn</title></svelte:head>

<section class="container-page py-20">
	<div class="mx-auto max-w-2xl text-center">
		<h1 class="text-4xl font-bold tracking-tight text-slate-900">{i18n.t('pricing.title')}</h1>
		<p class="mt-4 text-lg text-slate-600">{i18n.t('pricing.subtitle')}</p>
	</div>

	<div class="mx-auto mt-12 max-w-lg">
		<div class="card border-brand-300 p-8 ring-1 ring-brand-200">
			<h2 class="text-lg font-semibold text-slate-900">{i18n.t('pricing.free.name')}</h2>
			<p class="mt-3 flex items-baseline gap-2">
				<span class="text-5xl font-bold tracking-tight text-slate-900">
					{i18n.t('pricing.free.price')}
				</span>
				<span class="text-sm text-slate-500">{i18n.t('pricing.free.period')}</span>
			</p>
			<ul class="mt-7 space-y-3 text-sm text-slate-700">
				{#each included as item (item)}
					<li class="flex items-start gap-2.5">
						<svg
							viewBox="0 0 20 20"
							class="mt-0.5 h-4 w-4 shrink-0 fill-brand-600"
							aria-hidden="true"
						>
							<path
								d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
							/>
						</svg>
						{item}
					</li>
				{/each}
			</ul>
			<a href="/qr/new" class="btn-primary mt-8 w-full py-3">{i18n.t('pricing.free.cta')}</a>
		</div>
	</div>

	<!-- G2/G4: the pricing commitments are the product story, so they are stated up front. -->
	<div class="mx-auto mt-12 max-w-2xl card p-8">
		<h2 class="text-xl font-semibold text-slate-900">{i18n.t('pricing.later.title')}</h2>
		<ul class="mt-4 space-y-3 text-slate-700">
			<li class="flex items-start gap-2.5">
				<span class="badge mt-0.5 bg-slate-100 text-slate-600">G4</span>
				{i18n.t('pricing.later.monthly')}
			</li>
			<li class="flex items-start gap-2.5">
				<span class="badge mt-0.5 bg-slate-100 text-slate-600">G2</span>
				{i18n.t('pricing.later.flat')}
			</li>
			<li class="flex items-start gap-2.5">
				<span class="badge mt-0.5 bg-brand-50 text-brand-700">G1</span>
				{i18n.t('pricing.later.permanent')}
			</li>
		</ul>
	</div>
</section>
