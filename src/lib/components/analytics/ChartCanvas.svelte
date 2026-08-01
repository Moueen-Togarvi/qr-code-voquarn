<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import type { Chart as ChartJS, ChartConfiguration } from 'chart.js';

	let { config, height = 260 }: { config: ChartConfiguration; height?: number } = $props();

	let canvas: HTMLCanvasElement | undefined = $state();
	let chart: ChartJS | null = null;

	/**
	 * Chart.js draws to a canvas, so — same as `qr-code-styling` in the QR
	 * preview — this must never run during SSR. Only the pieces actually used
	 * (line + bar) are registered, not the full `chart.js/auto` bundle, to
	 * keep this out of the client bundle otherwise.
	 */
	onMount(async () => {
		const {
			Chart,
			LineController,
			BarController,
			CategoryScale,
			LinearScale,
			PointElement,
			LineElement,
			BarElement,
			Tooltip,
			Legend,
			Filler
		} = await import('chart.js');
		Chart.register(
			LineController,
			BarController,
			CategoryScale,
			LinearScale,
			PointElement,
			LineElement,
			BarElement,
			Tooltip,
			Legend,
			Filler
		);

		if (canvas) chart = new Chart(canvas, config);
	});

	$effect(() => {
		if (!chart) return;
		chart.data = config.data;
		chart.options = config.options ?? {};
		chart.update();
	});

	onDestroy(() => chart?.destroy());
</script>

<div style="height: {height}px">
	<canvas bind:this={canvas}></canvas>
</div>
