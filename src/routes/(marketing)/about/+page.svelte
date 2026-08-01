<script lang="ts">
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();
</script>

<svelte:head><title>About — Voquarn</title></svelte:head>

<section class="container-page py-20">
	<div class="mx-auto max-w-2xl">
		<h1 class="text-4xl font-bold tracking-tight text-slate-900">{i18n.t('about.title')}</h1>
		<p class="mt-6 text-lg leading-relaxed text-slate-700">{i18n.t('about.body')}</p>

		<div class="mt-12 card p-8">
			<h2 class="text-xl font-semibold text-slate-900">{i18n.t('about.contact.title')}</h2>
			<p class="mt-2 text-slate-600">{i18n.t('about.contact.body')}</p>
			<a href="mailto:hello@voquarn.com" class="btn-primary mt-6">hello@voquarn.com</a>
		</div>

		<div class="mt-8 card p-8">
			<h2 class="text-xl font-semibold text-slate-900">How we handle your data</h2>
			<p class="mt-2 text-slate-600">
				We do not store raw IP addresses. When a code is scanned we record a one-way pseudonym that
				rotates every day, a truncated user agent, and a country code where the network provides
				one. That is enough to tell you how a campaign performed and not enough to follow anyone
				around.
			</p>
		</div>
	</div>
</section>
