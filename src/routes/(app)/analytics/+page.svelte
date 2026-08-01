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
	let range = $state<Exclude<RangePreset, 'custom'>>(data.range);
	// svelte-ignore state_referenced_locally
	let granularity = $state<Granularity>(data.granularity);
	// svelte-ignore state_referenced_locally
	let summary = $state(data.summary);
	// SvelteKit's load-data serialization (devalue) preserves real `Date`
	// instances, but the client-side refetch below goes through plain JSON —
	// normalise to ISO strings here so `points` has one consistent shape no
	// matter which source populated it.
	// svelte-ignore state_referenced_locally
	let points = $state(data.timeseries.map((p) => ({ bucket: p.bucket.toISOString(), scans: p.scans })));
	let loading = $state(false);

	let mounted = false;
	$effect(() => {
		range;
		granularity;
		if (!mounted) {
			mounted = true;
			return;
		}
		void refresh();
	});

	async function refresh() {
		loading = true;
		try {
			const [summaryRes, tsRes] = await Promise.all([
				fetch(`/api/analytics/summary?range=${range}`).then((r) => r.json()),
				fetch(`/api/analytics/timeseries?range=${range}&granularity=${granularity}`).then((r) => r.json())
			]);
			summary = summaryRes;
			points = tsRes.points;
			// Reflects the server's own bounded-granularity coarsening, e.g.
			// "hourly" over 90 days silently becomes something coarser.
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

<svelte:head><title>{i18n.t('analytics.title')} — Voquarn</title></svelte:head>

<div class="container-page">
	<div class="flex flex-wrap items-end justify-between gap-4 print:hidden">
		<div>
			<h1 class="text-3xl font-bold tracking-tight text-slate-900">{i18n.t('analytics.title')}</h1>
			<p class="mt-1 text-sm text-slate-500">{i18n.t('analytics.subtitle')}</p>
		</div>
		<div class="flex flex-wrap gap-2">
			<a href="/api/analytics/export?range={range}" class="btn-secondary">{i18n.t('analytics.export.csv')}</a>
			<button type="button" class="btn-secondary" onclick={() => window.print()}>
				{i18n.t('analytics.export.print')}
			</button>
		</div>
	</div>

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
			<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
				<StatCard label={i18n.t('analytics.card.totalScans')} value={formatNumber(summary.totalScans, i18n.locale)} />
				<StatCard
					label={i18n.t('analytics.card.uniqueScans')}
					value={formatNumber(summary.uniqueIshScans, i18n.locale)}
					hint={i18n.t('analytics.card.uniqueScans.hint')}
				/>
				<StatCard
					label={i18n.t('analytics.card.activeCodes')}
					value={summary.activeCodes === null ? '—' : formatNumber(summary.activeCodes, i18n.locale)}
				/>
				<StatCard
					label={i18n.t('analytics.card.topCode')}
					value={summary.topCode?.title ?? i18n.t('analytics.card.topCode.none')}
					caption={summary.topCode ? `${formatNumber(summary.topCode.scans, i18n.locale)} scans` : ''}
				/>
			</div>

			<div class="mt-4 card p-5">
				<p class="text-sm font-medium text-slate-500">{i18n.t('analytics.card.trend')}</p>
				<p class="mt-1 text-2xl font-bold tracking-tight text-slate-900">
					{formatPercent(summary.trend.percentChange, i18n.locale)}
				</p>
				<p class="mt-1 text-xs text-slate-500">
					{formatNumber(summary.trend.current, i18n.locale)} vs {formatNumber(summary.trend.previous, i18n.locale)}
				</p>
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
</div>
