<script lang="ts">
	import { useI18n } from '$lib/i18n/context';
	import type { PageData } from './$types';
	import type { Granularity, RangePreset } from '$lib/analytics/range';
	import RangePicker from '$lib/components/analytics/RangePicker.svelte';
	import GranularityPicker from '$lib/components/analytics/GranularityPicker.svelte';
	import StatCard from '$lib/components/analytics/StatCard.svelte';
	import TimeseriesChart from '$lib/components/analytics/TimeseriesChart.svelte';
	import RankedBarChart from '$lib/components/analytics/RankedBarChart.svelte';
	import { formatCountryName, formatNumber, formatPercent } from '$lib/analytics/format';

	let { data }: { data: PageData } = $props();
	const i18n = useI18n();

	// svelte-ignore state_referenced_locally
	const isStatic = data.code.type === 'static';

	// svelte-ignore state_referenced_locally
	let range = $state<Exclude<RangePreset, 'custom'>>(data.range);
	// svelte-ignore state_referenced_locally
	let granularity = $state<Granularity>(data.granularity);
	// svelte-ignore state_referenced_locally
	let summary = $state(data.summary);
	// svelte-ignore state_referenced_locally
	let points = $state(data.timeseries.map((p) => ({ bucket: p.bucket.toISOString(), scans: p.scans })));
	let loading = $state(false);

	let mounted = false;
	$effect(() => {
		range;
		granularity;
		if (isStatic) return; // nothing to refetch — see the load function's note
		if (!mounted) {
			mounted = true;
			return;
		}
		void refresh();
	});

	async function refresh() {
		loading = true;
		try {
			const codeId = data.code.id;
			const [summaryRes, tsRes] = await Promise.all([
				fetch(`/api/analytics/summary?range=${range}&codeId=${codeId}`).then((r) => r.json()),
				fetch(`/api/analytics/timeseries?range=${range}&granularity=${granularity}&codeId=${codeId}`).then((r) =>
					r.json()
				)
			]);
			summary = summaryRes;
			points = tsRes.points;
			granularity = tsRes.granularity;
		} finally {
			loading = false;
		}
	}

	const hasData = $derived(summary.totalScans > 0);
	const geoRows = $derived(
		summary.geo.map((g) => ({ name: formatCountryName(g.country, i18n.locale), scans: g.scans }))
	);
	const deviceRows = $derived(
		summary.devices.map((d) => ({ name: i18n.t(`analytics.device.${d.deviceType}`), scans: d.scans }))
	);
	const osRows = $derived(summary.os.map((o) => ({ name: o.name, scans: o.scans })));
	const browserRows = $derived(summary.browsers.map((b) => ({ name: b.name, scans: b.scans })));
</script>

<svelte:head><title>{data.code.title} — {i18n.t('analytics.perCode.title')} — Voquarn</title></svelte:head>

<div class="container-page">
	<div class="print:hidden">
		<a href="/analytics" class="btn-ghost px-0 text-sm">← {i18n.t('analytics.perCode.back')}</a>
	</div>

	<div class="mt-2 flex flex-wrap items-end justify-between gap-4">
		<div>
			<div class="flex flex-wrap items-center gap-2">
				<span class="badge {data.code.type === 'dynamic' ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-600'}">
					{data.code.type === 'dynamic' ? i18n.t('home.types.dynamic.title') : i18n.t('home.types.static.title')}
				</span>
				{#if !data.code.isActive}
					<span class="badge bg-amber-50 text-amber-700">{i18n.t('dashboard.paused')}</span>
				{/if}
			</div>
			<h1 class="mt-2 text-3xl font-bold tracking-tight text-slate-900">{data.code.title}</h1>
		</div>
		{#if !isStatic}
			<div class="flex flex-wrap gap-2 print:hidden">
				<a href="/api/analytics/export?range={range}&codeId={data.code.id}" class="btn-secondary">
					{i18n.t('analytics.export.csv')}
				</a>
				<button type="button" class="btn-secondary" onclick={() => window.print()}>
					{i18n.t('analytics.export.print')}
				</button>
			</div>
		{/if}
	</div>

	{#if isStatic}
		<div class="mt-8 card p-8">
			<p class="text-slate-700">{i18n.t('analytics.perCode.staticNote')}</p>
		</div>
	{:else}
		{#if !data.code.isActive}
			<p class="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
				{i18n.t('analytics.perCode.pausedNote')}
			</p>
		{/if}

		<div class="mt-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
			<RangePicker bind:range />
			<GranularityPicker bind:granularity />
		</div>

		<div class="mt-8 transition-opacity" class:opacity-50={loading}>
			{#if !hasData}
				<div class="card p-12 text-center">
					<h2 class="text-lg font-semibold text-slate-900">{i18n.t('analytics.empty.title')}</h2>
					<p class="mx-auto mt-2 max-w-md text-slate-600">{i18n.t('analytics.empty.body')}</p>
				</div>
			{:else}
				<div class="grid gap-4 sm:grid-cols-3">
					<StatCard label={i18n.t('analytics.card.totalScans')} value={formatNumber(summary.totalScans, i18n.locale)} />
					<StatCard
						label={i18n.t('analytics.card.uniqueScans')}
						value={formatNumber(summary.uniqueIshScans, i18n.locale)}
						hint={i18n.t('analytics.card.uniqueScans.hint')}
					/>
					<StatCard label={i18n.t('analytics.card.trend')} value={formatPercent(summary.trend.percentChange, i18n.locale)} />
				</div>

				<div class="mt-6 card p-6">
					<h2 class="text-sm font-semibold text-slate-500">{i18n.t('analytics.chart.timeseries.title')}</h2>
					<div class="mt-4">
						<TimeseriesChart {points} {granularity} locale={i18n.locale} />
					</div>
				</div>

				<div class="mt-6 grid gap-6 lg:grid-cols-2">
					<div class="card p-6">
						<h2 class="text-sm font-semibold text-slate-500">{i18n.t('analytics.chart.geo.title')}</h2>
						<div class="mt-4">
							{#if geoRows.length > 0}
								<RankedBarChart rows={geoRows} />
							{:else}
								<p class="text-sm text-slate-500">{i18n.t('analytics.chart.empty')}</p>
							{/if}
						</div>
					</div>

					<div class="card p-6">
						<h2 class="text-sm font-semibold text-slate-500">{i18n.t('analytics.chart.device.title')}</h2>
						<div class="mt-4">
							{#if deviceRows.length > 0}
								<RankedBarChart rows={deviceRows} />
							{:else}
								<p class="text-sm text-slate-500">{i18n.t('analytics.chart.empty')}</p>
							{/if}
						</div>
					</div>

					<div class="card p-6">
						<h2 class="text-sm font-semibold text-slate-500">{i18n.t('analytics.chart.os.title')}</h2>
						<div class="mt-4">
							{#if osRows.length > 0}
								<RankedBarChart rows={osRows} />
							{:else}
								<p class="text-sm text-slate-500">{i18n.t('analytics.chart.empty')}</p>
							{/if}
						</div>
					</div>

					<div class="card p-6">
						<h2 class="text-sm font-semibold text-slate-500">{i18n.t('analytics.chart.browser.title')}</h2>
						<div class="mt-4">
							{#if browserRows.length > 0}
								<RankedBarChart rows={browserRows} />
							{:else}
								<p class="text-sm text-slate-500">{i18n.t('analytics.chart.empty')}</p>
							{/if}
						</div>
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>
