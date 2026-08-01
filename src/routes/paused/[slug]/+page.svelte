<script lang="ts">
	import Logo from '$lib/components/Logo.svelte';
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();
</script>

<svelte:head>
	<title>{i18n.t('paused.title')} — Voquarn</title>
	<!-- A paused code is temporary; it should not accumulate search results. -->
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="flex min-h-screen items-center justify-center px-5 py-16">
	<div class="card w-full max-w-lg p-10 text-center">
		<a href="/" class="inline-block"><Logo /></a>
		<h1 class="mt-8 text-2xl font-bold text-slate-900">{i18n.t('paused.title')}</h1>
		<p class="mt-4 leading-relaxed text-slate-600">{i18n.t('paused.body')}</p>
		<a href="/" class="btn-secondary mt-8">{i18n.t('paused.home')}</a>
	</div>
</div>
