import type { BlockContent, BlockType } from './block';

export interface BlockDraft {
	type: BlockType;
	content: BlockContent;
}

export type TemplateId = 'blank' | 'linkInBio' | 'businessCard' | 'menu' | 'event';

export const TEMPLATE_IDS: TemplateId[] = ['blank', 'linkInBio', 'businessCard', 'menu', 'event'];

/**
 * Starter block sets, not stored templates — picking one just pre-populates
 * the builder's in-memory block list, which the user then edits and saves
 * like any other page. No template-management system needed for a fixed,
 * small starter set.
 */
export function templateBlocks(id: TemplateId): BlockDraft[] {
	switch (id) {
		case 'blank':
			return [];

		case 'linkInBio':
			return [
				{ type: 'heading', content: { type: 'heading', text: 'Your Name', level: 'h1' } },
				{ type: 'text', content: { type: 'text', text: 'A short bio goes here.' } },
				{ type: 'links', content: { type: 'links', items: [{ label: 'My website', url: '' }] } },
				{ type: 'social', content: { type: 'social', items: [] } }
			];

		case 'businessCard':
			return [
				{ type: 'heading', content: { type: 'heading', text: 'Your Name', level: 'h1' } },
				{ type: 'text', content: { type: 'text', text: 'Job title, Company' } },
				{ type: 'button', content: { type: 'button', label: 'Call me', url: 'tel:+10000000000' } },
				{ type: 'button', content: { type: 'button', label: 'Email me', url: 'mailto:you@example.com' } },
				{ type: 'social', content: { type: 'social', items: [] } }
			];

		case 'menu':
			return [
				{ type: 'heading', content: { type: 'heading', text: 'Our Menu', level: 'h1' } },
				{ type: 'text', content: { type: 'text', text: 'Starters' } },
				{ type: 'text', content: { type: 'text', text: 'Mains' } },
				{ type: 'text', content: { type: 'text', text: 'Desserts' } }
			];

		case 'event':
			return [
				{ type: 'heading', content: { type: 'heading', text: 'Event Name', level: 'h1' } },
				{ type: 'text', content: { type: 'text', text: 'Date, time and location.' } },
				{ type: 'button', content: { type: 'button', label: 'Get tickets', url: '' } }
			];
	}
}
