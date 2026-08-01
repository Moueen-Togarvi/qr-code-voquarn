<script lang="ts">
	import { LANDING_FONTS, type LandingTheme } from '$lib/landing/theme';
	import { IMAGE_MAX_BYTES } from '$lib/landing/block';
	import { useI18n } from '$lib/i18n/context';

	let { theme = $bindable() }: { theme: LandingTheme } = $props();

	const i18n = useI18n();
	let logoError = $state('');

	/** Same capped-data-URI pattern as the QR logo in DesignPanel — see its comment for why. */
	function onLogoChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		logoError = '';
		if (!file) return;

		if (file.size > IMAGE_MAX_BYTES) {
			logoError = `Image must be under ${Math.round(IMAGE_MAX_BYTES / 1024)} KB`;
			input.value = '';
			return;
		}

		const reader = new FileReader();
		reader.onload = () => {
			theme.logo = String(reader.result);
		};
		reader.readAsDataURL(file);
	}
</script>

<fieldset class="card p-6">
	<legend class="px-1 text-sm font-semibold text-slate-500">{i18n.t('landing.builder.theme')}</legend>

	<div class="mt-4 grid gap-5 sm:grid-cols-2">
		<div>
			<label class="label" for="theme-bg">{i18n.t('landing.builder.theme.background')}</label>
			<div class="flex items-center gap-2">
				<input id="theme-bg" type="color" bind:value={theme.background} class="h-10 w-14 cursor-pointer rounded border border-slate-300 bg-white" />
				<input class="input font-mono" bind:value={theme.background} aria-label="Hex" />
			</div>
		</div>

		<div>
			<label class="label" for="theme-fg">{i18n.t('landing.builder.theme.foreground')}</label>
			<div class="flex items-center gap-2">
				<input id="theme-fg" type="color" bind:value={theme.foreground} class="h-10 w-14 cursor-pointer rounded border border-slate-300 bg-white" />
				<input class="input font-mono" bind:value={theme.foreground} aria-label="Hex" />
			</div>
		</div>

		<div>
			<label class="label" for="theme-accent">{i18n.t('landing.builder.theme.accent')}</label>
			<div class="flex items-center gap-2">
				<input id="theme-accent" type="color" bind:value={theme.accent} class="h-10 w-14 cursor-pointer rounded border border-slate-300 bg-white" />
				<input class="input font-mono" bind:value={theme.accent} aria-label="Hex" />
			</div>
		</div>

		<div>
			<label class="label" for="theme-font">{i18n.t('landing.builder.theme.font')}</label>
			<select id="theme-font" class="input" bind:value={theme.font}>
				{#each LANDING_FONTS as font (font)}
					<option value={font}>{font}</option>
				{/each}
			</select>
		</div>

		<div class="sm:col-span-2">
			<label class="label" for="theme-logo">{i18n.t('landing.builder.theme.logo')}</label>
			<div class="flex flex-wrap items-center gap-3">
				<input
					id="theme-logo"
					type="file"
					accept="image/png,image/jpeg,image/webp,image/gif"
					onchange={onLogoChange}
					class="text-sm file:me-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700"
				/>
				{#if theme.logo}
					<button type="button" class="btn-ghost px-3 py-1.5 text-xs" onclick={() => (theme.logo = null)}>
						{i18n.t('design.logo.remove')}
					</button>
				{/if}
			</div>
			{#if logoError}<p class="field-error">{logoError}</p>{/if}
		</div>
	</div>
</fieldset>
