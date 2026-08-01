import { describe, expect, it } from 'vitest';
import { en } from './en';
import { ur } from './ur';
import { ar } from './ar';

/**
 * Phase 3's "full multilingual rollout" means Urdu and Arabic actually have
 * every string, not a partial scaffold — this guards against that
 * regressing silently as new keys get added by a later feature and someone
 * forgets the ur/ar side.
 */
describe('translation coverage', () => {
	const enKeys = Object.keys(en);

	it('Urdu has a translation for every English key', () => {
		const missing = enKeys.filter((k) => !(k in ur));
		expect(missing).toEqual([]);
	});

	it('Arabic has a translation for every English key', () => {
		const missing = enKeys.filter((k) => !(k in ar));
		expect(missing).toEqual([]);
	});

	it('neither locale defines a key English does not have (dead/renamed keys)', () => {
		const enSet = new Set(enKeys);
		expect(Object.keys(ur).filter((k) => !enSet.has(k))).toEqual([]);
		expect(Object.keys(ar).filter((k) => !enSet.has(k))).toEqual([]);
	});
});

function placeholders(value: string): Set<string> {
	return new Set([...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!));
}

describe('interpolation placeholders stay consistent across locales', () => {
	const enKeys = Object.keys(en) as (keyof typeof en)[];

	it('Urdu never drops or renames a {placeholder} from the English string', () => {
		const mismatches = enKeys
			.filter((k) => k in ur)
			.filter((k) => {
				const enSet = placeholders(en[k]);
				const urSet = placeholders((ur as typeof en)[k]);
				return enSet.size !== urSet.size || [...enSet].some((p) => !urSet.has(p));
			});
		expect(mismatches).toEqual([]);
	});

	it('Arabic never drops or renames a {placeholder} from the English string', () => {
		const mismatches = enKeys
			.filter((k) => k in ar)
			.filter((k) => {
				const enSet = placeholders(en[k]);
				const arSet = placeholders((ar as typeof en)[k]);
				return enSet.size !== arSet.size || [...enSet].some((p) => !arSet.has(p));
			});
		expect(mismatches).toEqual([]);
	});
});
