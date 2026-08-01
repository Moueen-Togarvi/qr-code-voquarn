<script lang="ts">
	import type { RangePreset } from '$lib/analytics/range';
	import { useI18n } from '$lib/i18n/context';

	let { range = $bindable() }: { range: Exclude<RangePreset, 'custom'> } = $props();

	const i18n = useI18n();
	const presets: Exclude<RangePreset, 'custom'>[] = ['7d', '30d', '90d'];
</script>

<div class="flex flex-wrap gap-2" role="group">
	{#each presets as preset (preset)}
		<button
			type="button"
			class={range === preset ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'}
			aria-pressed={range === preset}
			onclick={() => (range = preset)}
		>
			{i18n.t(`analytics.range.${preset}`)}
		</button>
	{/each}
</div>
