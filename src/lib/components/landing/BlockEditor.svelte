<script lang="ts">
	import type { BlockContent } from '$lib/landing/block';
	import { IMAGE_MAX_BYTES, SOCIAL_PLATFORMS } from '$lib/landing/block';
	import { parseVideoUrl } from '$lib/landing/video';
	import { useI18n } from '$lib/i18n/context';

	let { content = $bindable() }: { content: BlockContent } = $props();

	const i18n = useI18n();
	let imageError = $state('');
	// Left blank even when editing an existing video block — the confirmation
	// line below (`content.provider · content.videoId`) already shows what's
	// saved; this field is only for entering a *new* URL to replace it.
	let videoInput = $state('');
	let videoError = $state('');

	function onImageChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		imageError = '';
		if (!file || content.type !== 'image') return;

		if (file.size > IMAGE_MAX_BYTES) {
			imageError = `Image must be under ${Math.round(IMAGE_MAX_BYTES / 1024)} KB`;
			input.value = '';
			return;
		}

		const reader = new FileReader();
		reader.onload = () => {
			if (content.type === 'image') content.src = String(reader.result);
		};
		reader.readAsDataURL(file);
	}

	function onVideoInput() {
		videoError = '';
		if (content.type !== 'video' || !videoInput.trim()) return;
		const parsed = parseVideoUrl(videoInput);
		if (!parsed) {
			videoError = i18n.t('landing.field.videoInvalid');
			return;
		}
		content.provider = parsed.provider;
		content.videoId = parsed.videoId;
	}

	function addLinkItem() {
		if (content.type === 'links') content.items = [...content.items, { label: '', url: '' }];
	}
	function removeLinkItem(index: number) {
		if (content.type === 'links') content.items = content.items.filter((_, i) => i !== index);
	}

	function addSocialItem() {
		if (content.type === 'social') content.items = [...content.items, { platform: 'website', url: '' }];
	}
	function removeSocialItem(index: number) {
		if (content.type === 'social') content.items = content.items.filter((_, i) => i !== index);
	}
</script>

{#if content.type === 'heading'}
	<div class="grid gap-3 sm:grid-cols-[1fr_120px]">
		<div>
			<label class="label" for="heading-text">{i18n.t('landing.field.headingText')}</label>
			<input id="heading-text" class="input" bind:value={content.text} />
		</div>
		<div>
			<label class="label" for="heading-level">{i18n.t('landing.field.headingLevel')}</label>
			<select id="heading-level" class="input" bind:value={content.level}>
				<option value="h1">H1</option>
				<option value="h2">H2</option>
				<option value="h3">H3</option>
			</select>
		</div>
	</div>
{:else if content.type === 'text'}
	<label class="label" for="text-content">{i18n.t('landing.field.text')}</label>
	<textarea id="text-content" class="input min-h-24" bind:value={content.text}></textarea>
{:else if content.type === 'image'}
	<div class="space-y-3">
		<div>
			<label class="label" for="image-upload">{i18n.t('landing.field.imageUpload')}</label>
			<input
				id="image-upload"
				type="file"
				accept="image/png,image/jpeg,image/webp,image/gif"
				onchange={onImageChange}
				class="text-sm file:me-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700"
			/>
			{#if imageError}<p class="field-error">{imageError}</p>{/if}
		</div>
		{#if content.src}<img src={content.src} alt="" class="h-32 w-32 rounded-lg object-cover" />{/if}
		<div>
			<label class="label" for="image-alt">{i18n.t('landing.field.imageAlt')}</label>
			<input id="image-alt" class="input" bind:value={content.alt} />
		</div>
	</div>
{:else if content.type === 'button'}
	<div class="grid gap-3 sm:grid-cols-2">
		<div>
			<label class="label" for="button-label">{i18n.t('landing.field.buttonLabel')}</label>
			<input id="button-label" class="input" bind:value={content.label} />
		</div>
		<div>
			<label class="label" for="button-url">{i18n.t('landing.field.buttonUrl')}</label>
			<input id="button-url" class="input" type="url" bind:value={content.url} />
		</div>
	</div>
{:else if content.type === 'links'}
	<div class="space-y-3">
		{#each content.items as item, i (i)}
			<div class="flex items-end gap-2">
				<div class="flex-1">
					<label class="label" for="link-label-{i}">{i18n.t('landing.field.linkLabel')}</label>
					<input id="link-label-{i}" class="input" bind:value={item.label} />
				</div>
				<div class="flex-1">
					<label class="label" for="link-url-{i}">{i18n.t('landing.field.linkUrl')}</label>
					<input id="link-url-{i}" class="input" type="url" bind:value={item.url} />
				</div>
				<button type="button" class="btn-ghost px-3 py-2.5 text-xs" onclick={() => removeLinkItem(i)}>✕</button>
			</div>
		{/each}
		<button type="button" class="btn-secondary px-3 py-1.5 text-xs" onclick={addLinkItem}>
			{i18n.t('landing.field.addLink')}
		</button>
	</div>
{:else if content.type === 'social'}
	<div class="space-y-3">
		{#each content.items as item, i (i)}
			<div class="flex items-end gap-2">
				<div>
					<label class="label" for="social-platform-{i}">{i18n.t('landing.field.socialPlatform')}</label>
					<select id="social-platform-{i}" class="input" bind:value={item.platform}>
						{#each SOCIAL_PLATFORMS as platform (platform)}
							<option value={platform}>{platform}</option>
						{/each}
					</select>
				</div>
				<div class="flex-1">
					<label class="label" for="social-url-{i}">{i18n.t('landing.field.socialUrl')}</label>
					<input id="social-url-{i}" class="input" type="url" bind:value={item.url} />
				</div>
				<button type="button" class="btn-ghost px-3 py-2.5 text-xs" onclick={() => removeSocialItem(i)}>✕</button>
			</div>
		{/each}
		<button type="button" class="btn-secondary px-3 py-1.5 text-xs" onclick={addSocialItem}>
			{i18n.t('landing.field.addSocial')}
		</button>
	</div>
{:else if content.type === 'video'}
	<div>
		<label class="label" for="video-url">{i18n.t('landing.field.videoUrl')}</label>
		<input
			id="video-url"
			class="input"
			type="url"
			placeholder="https://www.youtube.com/watch?v=..."
			bind:value={videoInput}
			onblur={onVideoInput}
		/>
		{#if videoError}<p class="field-error">{videoError}</p>{/if}
		{#if content.videoId}<p class="mt-1.5 text-xs text-emerald-700">{content.provider} · {content.videoId}</p>{/if}
	</div>
{/if}
