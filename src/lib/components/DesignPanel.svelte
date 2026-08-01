<script lang="ts">
	import {
		DOT_SHAPES,
		EYE_SHAPES,
		LOGO_MAX_BYTES,
		type DesignConfig,
		type DotShape,
		type EyeShape
	} from '$lib/qr/design';
	import { useI18n } from '$lib/i18n/context';

	let { design = $bindable() }: { design: DesignConfig } = $props();

	const i18n = useI18n();

	let logoError = $state('');

	const dotLabels: Record<DotShape, string> = {
		square: 'Square',
		rounded: 'Rounded',
		dots: 'Dots',
		classy: 'Classy',
		'extra-rounded': 'Extra rounded'
	};
	const eyeLabels: Record<EyeShape, string> = {
		square: 'Square',
		dot: 'Dot',
		'extra-rounded': 'Rounded'
	};

	/**
	 * Phase 1 has no blob storage, so the logo travels as a data URI inside
	 * `design_config`. The size cap is checked here for instant feedback and
	 * again server-side in the Zod schema, which is the check that counts.
	 */
	function onLogoChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		logoError = '';
		if (!file) return;

		if (file.size > LOGO_MAX_BYTES) {
			logoError = i18n.t('design.logo.hint');
			input.value = '';
			return;
		}

		const reader = new FileReader();
		reader.onload = () => {
			design.logo = String(reader.result);
			// A logo punches a hole in the matrix; High error correction is what
			// keeps the code readable, so it is forced rather than suggested.
			design.errorCorrection = 'H';
		};
		reader.readAsDataURL(file);
	}
</script>

<fieldset class="card p-6">
	<legend class="px-1 text-sm font-semibold text-slate-500">{i18n.t('design.title')}</legend>

	<div class="mt-4 grid gap-5 sm:grid-cols-2">
		<div>
			<label class="label" for="design-fg">{i18n.t('design.foreground')}</label>
			<div class="flex items-center gap-2">
				<input
					id="design-fg"
					type="color"
					bind:value={design.foreground}
					class="h-10 w-14 cursor-pointer rounded border border-slate-300 bg-white"
				/>
				<input class="input font-mono" bind:value={design.foreground} aria-label="Hex" />
			</div>
		</div>

		<div>
			<label class="label" for="design-bg">{i18n.t('design.background')}</label>
			<div class="flex items-center gap-2">
				<input
					id="design-bg"
					type="color"
					bind:value={design.background}
					class="h-10 w-14 cursor-pointer rounded border border-slate-300 bg-white"
				/>
				<input class="input font-mono" bind:value={design.background} aria-label="Hex" />
			</div>
		</div>

		<div>
			<label class="label" for="design-dot">{i18n.t('design.dotShape')}</label>
			<select id="design-dot" class="input" bind:value={design.dotShape}>
				{#each DOT_SHAPES as shape (shape)}
					<option value={shape}>{dotLabels[shape]}</option>
				{/each}
			</select>
		</div>

		<div>
			<label class="label" for="design-eye">{i18n.t('design.eyeShape')}</label>
			<select id="design-eye" class="input" bind:value={design.eyeShape}>
				{#each EYE_SHAPES as shape (shape)}
					<option value={shape}>{eyeLabels[shape]}</option>
				{/each}
			</select>
		</div>

		<div class="sm:col-span-2">
			<label class="label" for="design-logo">{i18n.t('design.logo')}</label>
			<div class="flex flex-wrap items-center gap-3">
				<input
					id="design-logo"
					type="file"
					accept="image/png,image/jpeg,image/webp,image/svg+xml"
					onchange={onLogoChange}
					class="text-sm file:me-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700"
				/>
				{#if design.logo}
					<button
						type="button"
						class="btn-ghost px-3 py-1.5 text-xs"
						onclick={() => (design.logo = null)}
					>
						{i18n.t('design.logo.remove')}
					</button>
				{/if}
			</div>
			<p class="mt-1.5 text-xs text-slate-500">{i18n.t('design.logo.hint')}</p>
			{#if logoError}<p class="field-error">{logoError}</p>{/if}
		</div>

		<div class="sm:col-span-2">
			<label class="label" for="design-ec">{i18n.t('design.errorCorrection')}</label>
			<select
				id="design-ec"
				class="input"
				bind:value={design.errorCorrection}
				disabled={!!design.logo}
			>
				<option value="L">Low (7%)</option>
				<option value="M">Medium (15%)</option>
				<option value="Q">Quartile (25%)</option>
				<option value="H">High (30%)</option>
			</select>
		</div>
	</div>
</fieldset>
