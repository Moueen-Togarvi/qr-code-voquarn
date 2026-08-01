<script lang="ts">
	import { page } from '$app/state';
	import { LOCALES, LOCALE_NAMES } from '$lib/i18n';
	import { useI18n } from '$lib/i18n/context';

	const i18n = useI18n();
</script>

<!--
	A plain form post so the language can be changed without JavaScript — the
	locale is a server-side cookie, not client state.
-->
<form method="POST" action="/api/locale" class="flex items-center gap-2">
	<input type="hidden" name="redirectTo" value={page.url.pathname + page.url.search} />
	<label class="sr-only" for="locale-select">{i18n.t('footer.language')}</label>
	<select
		id="locale-select"
		name="locale"
		class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700"
		onchange={(e) => e.currentTarget.form?.requestSubmit()}
	>
		{#each LOCALES as locale (locale)}
			<option value={locale} selected={locale === i18n.locale}>{LOCALE_NAMES[locale]}</option>
		{/each}
	</select>
	<noscript><button type="submit" class="btn-secondary px-2 py-1 text-xs">OK</button></noscript>
</form>
