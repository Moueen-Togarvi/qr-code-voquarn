<script lang="ts">
	import { page } from '$app/state';
	import Logo from './Logo.svelte';
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();
	let open = $state(false);

	const links = $derived([
		{ href: '/features', label: i18n.t('nav.features') },
		{ href: '/pricing', label: i18n.t('nav.pricing') },
		{ href: '/about', label: i18n.t('nav.about') }
	]);

	// Close the mobile menu whenever navigation lands somewhere new.
	$effect(() => {
		page.url.pathname;
		open = false;
	});
</script>

<header class="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur print:hidden">
	<div class="container-page flex h-16 items-center justify-between gap-4">
		<a href="/" class="shrink-0"><Logo /></a>

		<nav class="hidden items-center gap-1 md:flex">
			{#each links as link (link.href)}
				<a
					href={link.href}
					class="btn-ghost"
					aria-current={page.url.pathname === link.href ? 'page' : undefined}
				>
					{link.label}
				</a>
			{/each}
		</nav>

		<div class="hidden items-center gap-2 md:flex">
			<a href="/dashboard" class="btn-secondary">{i18n.t('nav.dashboard')}</a>
			<a href="/analytics" class="btn-secondary">{i18n.t('nav.analytics')}</a>
			<a href="/qr/new" class="btn-primary">{i18n.t('nav.create')}</a>
		</div>

		<button
			class="btn-ghost md:hidden"
			aria-expanded={open}
			aria-controls="mobile-nav"
			onclick={() => (open = !open)}
		>
			<span class="sr-only">{i18n.t('nav.menu')}</span>
			<svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2">
				{#if open}
					<path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" />
				{:else}
					<path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round" />
				{/if}
			</svg>
		</button>
	</div>

	{#if open}
		<div id="mobile-nav" class="border-t border-slate-200 bg-white md:hidden">
			<div class="container-page flex flex-col gap-1 py-3">
				{#each links as link (link.href)}
					<a href={link.href} class="btn-ghost justify-start">{link.label}</a>
				{/each}
				<a href="/dashboard" class="btn-secondary mt-1">{i18n.t('nav.dashboard')}</a>
				<a href="/analytics" class="btn-secondary">{i18n.t('nav.analytics')}</a>
				<a href="/qr/new" class="btn-primary">{i18n.t('nav.create')}</a>
			</div>
		</div>
	{/if}
</header>
