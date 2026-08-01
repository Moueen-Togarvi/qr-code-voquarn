<script lang="ts">
	import Logo from './Logo.svelte';
	import LanguageSwitcher from './LanguageSwitcher.svelte';
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();
</script>

<footer class="mt-24 border-t border-slate-200 bg-white print:hidden">
	<div class="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<Logo />
			<p class="mt-2 max-w-sm text-sm text-slate-600">{i18n.t('brand.tagline')}</p>
		</div>

		<div class="flex flex-col gap-4 sm:items-end">
			<nav class="flex flex-wrap gap-4 text-sm text-slate-600">
				<a href="/features" class="hover:text-slate-900">{i18n.t('nav.features')}</a>
				<a href="/pricing" class="hover:text-slate-900">{i18n.t('nav.pricing')}</a>
				<a href="/about" class="hover:text-slate-900">{i18n.t('nav.about')}</a>
			</nav>
			<LanguageSwitcher />
			<p class="text-xs text-slate-500">
				{i18n.t('footer.rights', { year: new Date().getFullYear() })}
			</p>
		</div>
	</div>
</footer>
