<script lang="ts">
	import { GRANULARITIES, type Granularity } from '$lib/analytics/range';
	import { useI18n } from '$lib/i18n/context';

	let { granularity = $bindable() }: { granularity: Granularity } = $props();

	const i18n = useI18n();
</script>

<div class="flex flex-wrap gap-2" role="group">
	{#each GRANULARITIES as g (g)}
		<button
			type="button"
			class={granularity === g ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'}
			aria-pressed={granularity === g}
			onclick={() => (granularity = g)}
		>
			{i18n.t(`analytics.granularity.${g}`)}
		</button>
	{/each}
</div>
