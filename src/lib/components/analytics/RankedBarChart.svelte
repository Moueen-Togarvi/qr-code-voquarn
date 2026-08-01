<script lang="ts">
	import type { ChartConfiguration } from 'chart.js';
	import ChartCanvas from './ChartCanvas.svelte';

	let { rows }: { rows: { name: string; scans: number }[] } = $props();

	const config = $derived<ChartConfiguration>({
		type: 'bar',
		data: {
			labels: rows.map((r) => r.name),
			datasets: [
				{
					label: 'Scans',
					data: rows.map((r) => r.scans),
					backgroundColor: '#3366f6',
					borderRadius: 4
				}
			]
		},
		options: {
			indexAxis: 'y',
			responsive: true,
			maintainAspectRatio: false,
			plugins: { legend: { display: false } },
			scales: {
				x: { beginAtZero: true, ticks: { precision: 0 } }
			}
		}
	});

	// Bars get squished at a fixed height once there are more than a few —
	// grow the canvas with the row count instead.
	const height = $derived(Math.max(120, rows.length * 36));
</script>

<ChartCanvas {config} {height} />
