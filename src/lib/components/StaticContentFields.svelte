<script lang="ts">
	import type { StaticContent, StaticKind } from '$lib/qr/payload';
	import { useI18n } from '$lib/i18n/context';

	let {
		content = $bindable(),
		errors = {}
	}: { content: StaticContent; errors?: Record<string, string> } = $props();

	const i18n = useI18n();

	const kinds: { value: StaticKind; label: string }[] = $derived([
		{ value: 'url', label: i18n.t('create.kind.url') },
		{ value: 'text', label: i18n.t('create.kind.text') },
		{ value: 'wifi', label: i18n.t('create.kind.wifi') },
		{ value: 'vcard', label: i18n.t('create.kind.vcard') }
	]);

	/**
	 * Each kind is a different shape, so switching rebuilds the object with that
	 * kind's defaults instead of carrying over fields that no longer apply.
	 */
	function switchKind(kind: StaticKind) {
		if (kind === content.kind) return;
		switch (kind) {
			case 'url':
				content = { kind: 'url', url: '' };
				break;
			case 'text':
				content = { kind: 'text', text: '' };
				break;
			case 'wifi':
				content = { kind: 'wifi', ssid: '', password: '', encryption: 'WPA', hidden: false };
				break;
			case 'vcard':
				content = { kind: 'vcard', firstName: '', lastName: '' };
				break;
		}
	}
</script>

<div>
	<span class="label">{i18n.t('create.content.label')}</span>
	<div class="mb-4 flex flex-wrap gap-2" role="tablist">
		{#each kinds as kind (kind.value)}
			<button
				type="button"
				role="tab"
				aria-selected={content.kind === kind.value}
				class={content.kind === kind.value ? 'btn-primary px-3 py-1.5 text-xs' : 'btn-secondary px-3 py-1.5 text-xs'}
				onclick={() => switchKind(kind.value)}
			>
				{kind.label}
			</button>
		{/each}
	</div>

	{#if content.kind === 'url'}
		<label class="label" for="static-url">{i18n.t('create.url.label')}</label>
		<input
			id="static-url"
			class="input"
			type="url"
			inputmode="url"
			placeholder="https://example.com"
			bind:value={content.url}
		/>
		{#if errors['staticContent.url']}<p class="field-error">{errors['staticContent.url']}</p>{/if}
	{:else if content.kind === 'text'}
		<label class="label" for="static-text">{i18n.t('create.text.label')}</label>
		<textarea id="static-text" class="input min-h-28" bind:value={content.text}></textarea>
		{#if errors['staticContent.text']}<p class="field-error">{errors['staticContent.text']}</p>{/if}
	{:else if content.kind === 'wifi'}
		<div class="grid gap-4 sm:grid-cols-2">
			<div>
				<label class="label" for="wifi-ssid">{i18n.t('create.wifi.ssid')}</label>
				<input id="wifi-ssid" class="input" bind:value={content.ssid} />
				{#if errors['staticContent.ssid']}<p class="field-error">{errors['staticContent.ssid']}</p>{/if}
			</div>
			<div>
				<label class="label" for="wifi-enc">{i18n.t('create.wifi.encryption')}</label>
				<select id="wifi-enc" class="input" bind:value={content.encryption}>
					<option value="WPA">WPA / WPA2 / WPA3</option>
					<option value="WEP">WEP</option>
					<option value="nopass">Open (no password)</option>
				</select>
			</div>
			{#if content.encryption !== 'nopass'}
				<div>
					<label class="label" for="wifi-pass">{i18n.t('create.wifi.password')}</label>
					<input id="wifi-pass" class="input" type="text" bind:value={content.password} />
				</div>
			{/if}
			<label class="flex items-end gap-2 pb-2.5 text-sm text-slate-700">
				<input type="checkbox" class="h-4 w-4 rounded border-slate-300" bind:checked={content.hidden} />
				{i18n.t('create.wifi.hidden')}
			</label>
		</div>
	{:else if content.kind === 'vcard'}
		<div class="grid gap-4 sm:grid-cols-2">
			<div>
				<label class="label" for="vcard-first">{i18n.t('create.vcard.firstName')}</label>
				<input id="vcard-first" class="input" bind:value={content.firstName} />
				{#if errors['staticContent.firstName']}
					<p class="field-error">{errors['staticContent.firstName']}</p>
				{/if}
			</div>
			<div>
				<label class="label" for="vcard-last">{i18n.t('create.vcard.lastName')}</label>
				<input id="vcard-last" class="input" bind:value={content.lastName} />
			</div>
			<div>
				<label class="label" for="vcard-org">{i18n.t('create.vcard.organization')}</label>
				<input id="vcard-org" class="input" bind:value={content.organization} />
			</div>
			<div>
				<label class="label" for="vcard-job">{i18n.t('create.vcard.jobTitle')}</label>
				<input id="vcard-job" class="input" bind:value={content.jobTitle} />
			</div>
			<div>
				<label class="label" for="vcard-phone">{i18n.t('create.vcard.phone')}</label>
				<input id="vcard-phone" class="input" type="tel" bind:value={content.phone} />
			</div>
			<div>
				<label class="label" for="vcard-email">{i18n.t('create.vcard.email')}</label>
				<input id="vcard-email" class="input" type="email" bind:value={content.email} />
				{#if errors['staticContent.email']}
					<p class="field-error">{errors['staticContent.email']}</p>
				{/if}
			</div>
			<div class="sm:col-span-2">
				<label class="label" for="vcard-web">{i18n.t('create.vcard.website')}</label>
				<input id="vcard-web" class="input" type="url" bind:value={content.website} />
			</div>
		</div>
	{/if}
</div>
