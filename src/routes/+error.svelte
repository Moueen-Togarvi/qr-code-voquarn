<script lang="ts">
	import { page } from '$app/state';
	import Logo from '$lib/components/Logo.svelte';
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();

	const isNotFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{isNotFound ? i18n.t('notfound.title') : i18n.t('error.generic')} — Voquarn</title>
</svelte:head>

<div class="flex min-h-screen items-center justify-center px-5 py-16">
	<div class="card w-full max-w-lg p-10 text-center">
		<a href="/" class="inline-block"><Logo /></a>
		<p class="mt-8 text-sm font-semibold text-brand-600">{page.status}</p>
		<h1 class="mt-2 text-2xl font-bold text-slate-900">
			{isNotFound ? i18n.t('notfound.title') : i18n.t('error.generic')}
		</h1>
		<p class="mt-4 text-slate-600">
			{isNotFound ? i18n.t('notfound.body') : (page.error?.message ?? '')}
		</p>
		<a href="/" class="btn-secondary mt-8">{i18n.t('paused.home')}</a>
	</div>
</div>
