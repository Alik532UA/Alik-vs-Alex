import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_PREFIX } from '$lib/services/storage';
import { game } from './state.svelte';

const KEY = STORAGE_PREFIX + 'loadout';
let store: Record<string, string> = {};

function load(value: unknown) {
	store[KEY] = JSON.stringify(value);
	game.loadSavedLoadout();
}

beforeEach(() => {
	game.applyPreset('balance');
	store = {};
	vi.stubGlobal('window', {
		localStorage: {
			getItem: (key: string) => store[key] ?? null,
			setItem: (key: string, value: string) => {
				store[key] = value;
			}
		}
	});
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('Saved loadout repair', () => {
	it('keeps a valid loadout and its preset untouched', () => {
		const saved = {
			towers: ['pile_driver', 'crane', 'exosuit', 'drill', 'mining_laser'],
			heroes: ['exosuit_hero', 'laser_hero'],
			preset: 'heavy'
		};
		load(saved);
		expect(game.selectedTowers).toEqual(saved.towers);
		expect(game.selectedHeroes).toEqual(saved.heroes);
		expect(game.activePresetId).toBe('heavy');
	});

	it('removes duplicates before cutting to the limits', () => {
		load({
			towers: [
				'drill',
				'drill',
				'crane',
				'drill',
				'fastener',
				'exosuit',
				'mine_layer',
				'robot_line'
			],
			heroes: ['laser_hero', 'laser_hero', 'flamer_hero', 'chemist_hero'],
			preset: 'balance'
		});
		expect(game.selectedTowers).toEqual(['drill', 'crane', 'fastener', 'exosuit', 'mine_layer']);
		expect(game.selectedHeroes).toEqual(['laser_hero', 'flamer_hero']);
		// The repaired set is no longer the saved preset
		expect(game.activePresetId).toBeNull();
	});

	it('writes the repaired loadout back', () => {
		load({ towers: ['drill', 'drill'], heroes: ['laser_hero'], preset: null });
		expect(JSON.parse(store[KEY])).toEqual({
			towers: ['drill'],
			heroes: ['laser_hero'],
			preset: null
		});
	});

	it('drops only unknown ids, not the whole loadout', () => {
		load({ towers: ['drill', 'old_tower', 7], heroes: ['laser_hero', null], preset: null });
		expect(game.selectedTowers).toEqual(['drill']);
		expect(game.selectedHeroes).toEqual(['laser_hero']);
	});

	it('keeps the default loadout when nothing usable is saved', () => {
		const towers = [...game.selectedTowers];
		load({ towers: ['old_tower'], heroes: [], preset: null });
		expect(game.selectedTowers).toEqual(towers);
		load({ towers: 'drill', heroes: ['laser_hero'] });
		expect(game.selectedTowers).toEqual(towers);
		expect(game.activePresetId).toBe('balance');
	});
});
