<script lang="ts">
	let {
		label,
		value,
		hint = '',
		caption = ''
	}: { label: string; value: string; hint?: string; caption?: string } = $props();
</script>

<div class="card p-5">
	<p class="text-sm font-medium text-slate-500" title={hint || undefined}>{label}</p>
	<p class="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
	{#if caption}<p class="mt-1 text-xs text-slate-500">{caption}</p>{/if}
</div>
