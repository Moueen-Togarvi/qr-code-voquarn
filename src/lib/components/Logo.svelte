<script lang="ts">
	let { class: className = '' }: { class?: string } = $props();
</script>

<span class="inline-flex items-center gap-2 {className}">
	<svg viewBox="0 0 32 32" class="h-7 w-7" aria-hidden="true">
		<rect width="32" height="32" rx="8" class="fill-brand-600" />
		<g fill="white">
			<rect x="7" y="7" width="7" height="7" rx="1.5" />
			<rect x="18" y="7" width="7" height="7" rx="1.5" />
			<rect x="7" y="18" width="7" height="7" rx="1.5" />
			<rect x="18" y="18" width="3" height="3" rx="0.8" />
			<rect x="22" y="22" width="3" height="3" rx="0.8" />
		</g>
	</svg>
	<span class="text-lg font-bold tracking-tight text-slate-900">Voquarn</span>
</span>
