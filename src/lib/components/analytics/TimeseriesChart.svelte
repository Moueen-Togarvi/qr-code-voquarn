<script lang="ts">
	import type { ChartConfiguration } from 'chart.js';
	import ChartCanvas from './ChartCanvas.svelte';
	import type { Granularity } from '$lib/analytics/range';
	import { formatBucketLabel } from '$lib/analytics/format';

	let {
		points,
		granularity,
		locale
	}: { points: { bucket: string; scans: number }[]; granularity: Granularity; locale: string } =
		$props();

	const config = $derived<ChartConfiguration>({
		type: 'line',
		data: {
			labels: points.map((p) => formatBucketLabel(new Date(p.bucket), granularity, locale)),
			datasets: [
				{
					label: 'Scans',
					data: points.map((p) => p.scans),
					borderColor: '#1f47eb',
					backgroundColor: 'rgba(31, 71, 235, 0.12)',
					fill: true,
					tension: 0.3,
					pointRadius: 0,
					borderWidth: 2
				}
			]
		},
		options: {
			responsive: true,
			maintainAspectRatio: false,
			plugins: { legend: { display: false } },
			scales: {
				x: { grid: { display: false } },
				y: { beginAtZero: true, ticks: { precision: 0 } }
			}
		}
	});
</script>

<ChartCanvas {config} />
