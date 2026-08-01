<script lang="ts">
	import { dndzone } from 'svelte-dnd-action';
	import BlockEditor from '$lib/components/landing/BlockEditor.svelte';
	import BlockRenderer from '$lib/components/landing/BlockRenderer.svelte';
	import ThemePanel from '$lib/components/landing/ThemePanel.svelte';
	import { BLOCK_TYPES, defaultBlockContent, type BlockContent, type BlockType } from '$lib/landing/block';
	import { TEMPLATE_IDS, templateBlocks, type TemplateId } from '$lib/landing/templates';
	import type { LandingTheme } from '$lib/landing/theme';
	import { useI18n } from '$lib/i18n/context';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const i18n = useI18n();

	interface Draft {
		id: string;
		type: BlockType;
		content: BlockContent;
	}

	// svelte-ignore state_referenced_locally
	let title = $state(data.page.title);
	// svelte-ignore state_referenced_locally
	let theme = $state<LandingTheme>({ ...data.page.themeConfig });
	// svelte-ignore state_referenced_locally
	let isPublished = $state(data.page.isPublished);
	// svelte-ignore state_referenced_locally
	let blocks = $state<Draft[]>(data.blocks.map((b) => ({ id: b.id, type: b.type, content: b.content as BlockContent })));

	let saving = $state(false);
	let saved = $state(false);
	let formError = $state('');

	function applyTemplate(id: TemplateId) {
		blocks = templateBlocks(id).map((b) => ({ id: crypto.randomUUID(), type: b.type, content: b.content }));
	}

	function addBlock(type: BlockType) {
		blocks = [...blocks, { id: crypto.randomUUID(), type, content: defaultBlockContent(type) }];
	}

	function removeBlock(id: string) {
		blocks = blocks.filter((b) => b.id !== id);
	}

	function moveBlock(index: number, direction: -1 | 1) {
		const target = index + direction;
		if (target < 0 || target >= blocks.length) return;
		const next = [...blocks];
		[next[index], next[target]] = [next[target]!, next[index]!];
		blocks = next;
	}

	function onDndConsider(e: CustomEvent<{ items: Draft[] }>) {
		blocks = e.detail.items;
	}
	function onDndFinalize(e: CustomEvent<{ items: Draft[] }>) {
		blocks = e.detail.items;
	}

	async function save() {
		saving = true;
		saved = false;
		formError = '';

		try {
			const pageRes = await fetch(`/api/landing/${data.page.id}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ title, themeConfig: theme, isPublished })
			});
			if (!pageRes.ok) {
				const body = await pageRes.json().catch(() => ({}));
				formError = body.message ?? i18n.t('error.generic');
				return;
			}

			const blocksRes = await fetch(`/api/landing/${data.page.id}/blocks`, {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(blocks.map((b, i) => ({ type: b.type, content: b.content, sortOrder: i })))
			});
			if (!blocksRes.ok) {
				const body = await blocksRes.json().catch(() => ({}));
				formError = body.message ?? i18n.t('error.generic');
				return;
			}

			saved = true;
		} catch {
			formError = i18n.t('error.generic');
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head><title>{i18n.t('landing.builder.title')} — Voquarn</title></svelte:head>

<div class="container-page">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<a href="/landing" class="btn-ghost px-0 text-sm">← {i18n.t('landing.builder.back')}</a>
	</div>

	<div class="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
		<div class="space-y-6">
			<div class="card space-y-4 p-6">
				<div>
					<label class="label" for="page-title">{i18n.t('landing.builder.pageTitle')}</label>
					<input id="page-title" class="input" bind:value={title} />
				</div>

				<label class="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
					<input type="checkbox" class="mt-0.5 h-4 w-4 rounded border-slate-300" bind:checked={isPublished} />
					<span>
						<span class="block font-medium text-slate-900">
							{isPublished ? i18n.t('landing.published') : i18n.t('landing.draft')}
						</span>
						<span class="mt-0.5 block text-sm text-slate-600">{i18n.t('landing.builder.publishHint')}</span>
					</span>
				</label>

				{#if isPublished}
					<p class="truncate font-mono text-xs text-brand-700">/p/{data.page.slug}</p>
				{/if}
			</div>

			<ThemePanel bind:theme />

			<div class="card p-6">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<h2 class="text-sm font-semibold text-slate-500">{i18n.t('landing.builder.blocks')}</h2>
				</div>

				{#if blocks.length === 0}
					<div class="mt-4 rounded-lg bg-slate-50 p-4">
						<p class="text-sm text-slate-600">{i18n.t('landing.builder.template')}</p>
						<div class="mt-3 flex flex-wrap gap-2">
							{#each TEMPLATE_IDS as id (id)}
								<button type="button" class="btn-secondary px-3 py-1.5 text-xs" onclick={() => applyTemplate(id)}>
									{i18n.t(`landing.builder.template.${id}` as 'landing.builder.template.blank')}
								</button>
							{/each}
						</div>
					</div>
				{:else}
					<div
						class="mt-4 space-y-4"
						use:dndzone={{ items: blocks, dragDisabled: false }}
						onconsider={onDndConsider}
						onfinalize={onDndFinalize}
					>
						{#each blocks as block, index (block.id)}
							<div class="rounded-lg border border-slate-200 p-4">
								<div class="mb-3 flex items-center justify-between">
									<span class="badge bg-slate-100 text-slate-600">
										{i18n.t(`landing.block.${block.type}` as 'landing.block.heading')}
									</span>
									<div class="flex gap-1">
										<button
											type="button"
											class="btn-ghost px-2 py-1 text-xs"
											disabled={index === 0}
											onclick={() => moveBlock(index, -1)}
											aria-label={i18n.t('landing.builder.moveUp')}
										>
											↑
										</button>
										<button
											type="button"
											class="btn-ghost px-2 py-1 text-xs"
											disabled={index === blocks.length - 1}
											onclick={() => moveBlock(index, 1)}
											aria-label={i18n.t('landing.builder.moveDown')}
										>
											↓
										</button>
										<button
											type="button"
											class="btn-ghost px-2 py-1 text-xs text-red-600"
											onclick={() => removeBlock(block.id)}
										>
											{i18n.t('landing.builder.removeBlock')}
										</button>
									</div>
								</div>
								<BlockEditor bind:content={block.content} />
							</div>
						{/each}
					</div>
				{/if}

				<div class="mt-4 flex flex-wrap gap-2">
					{#each BLOCK_TYPES as type (type)}
						<button type="button" class="btn-secondary px-3 py-1.5 text-xs" onclick={() => addBlock(type)}>
							+ {i18n.t(`landing.block.${type}` as 'landing.block.heading')}
						</button>
					{/each}
				</div>
			</div>

			{#if formError}
				<p class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>
			{/if}

			<div class="flex items-center gap-3">
				<button type="button" class="btn-primary px-6 py-3" disabled={saving} onclick={save}>
					{saving ? i18n.t('create.saving') : i18n.t('landing.builder.save')}
				</button>
				{#if saved}<span class="text-sm font-medium text-emerald-700">{i18n.t('landing.builder.saved')}</span>{/if}
			</div>
		</div>

		<div>
			<div class="card sticky top-24 overflow-hidden p-0">
				<p class="p-4 pb-0 text-sm font-semibold text-slate-500">{i18n.t('landing.builder.preview')}</p>
				<!-- Mobile-first: the preview is fixed to a phone-width frame, since that is how nearly every QR scan actually opens this page. -->
				<div class="mx-auto my-4 w-[320px] overflow-hidden rounded-2xl border border-slate-300 shadow-inner">
					<div class="max-h-[560px] overflow-y-auto" style="background-color: {theme.background}">
						<div class="flex flex-col gap-4 p-4">
							{#if theme.logo}
								<img src={theme.logo} alt="" class="mx-auto h-12 w-12 rounded-full object-cover" />
							{/if}
							{#if blocks.length === 0}
								<p class="text-center text-sm text-slate-400">{i18n.t('landing.builder.empty')}</p>
							{/if}
							{#each blocks as block (block.id)}
								<BlockRenderer block={block.content} {theme} />
							{/each}
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</div>
