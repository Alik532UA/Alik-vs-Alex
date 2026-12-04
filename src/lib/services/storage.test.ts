import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionStore, storage, STORAGE_PREFIX } from './storage';
import { getStoragePrefix } from './storagePrefix';

const mockStore: Record<string, string> = {};
const sessionMock: Record<string, string> = {};

const isSaveSummary = (value: unknown): value is { wave: number; credits: number } =>
	typeof value === 'object' &&
	value !== null &&
	!Array.isArray(value) &&
	'wave' in value &&
	typeof value.wave === 'number' &&
	'credits' in value &&
	typeof value.credits === 'number';

describe('Safe Storage Facade (STORAGE-NAMESPACE-v10)', () => {
	beforeEach(() => {
		for (const key of Object.keys(mockStore)) delete mockStore[key];
		for (const key of Object.keys(sessionMock)) delete sessionMock[key];
		(globalThis as unknown as { window: unknown }).window = {
			localStorage: {
				getItem: (key: string) => mockStore[key] ?? null,
				setItem: (key: string, value: string) => {
					mockStore[key] = value;
				},
				removeItem: (key: string) => {
					delete mockStore[key];
				},
				get length() {
					return Object.keys(mockStore).length;
				},
				key: (index: number) => Object.keys(mockStore)[index] ?? null
			},
			sessionStorage: {
				getItem: (key: string) => sessionMock[key] ?? null,
				setItem: (key: string, value: string) => {
					sessionMock[key] = value;
				},
				removeItem: (key: string) => {
					delete sessionMock[key];
				},
				get length() {
					return Object.keys(sessionMock).length;
				},
				key: (index: number) => Object.keys(sessionMock)[index] ?? null
			}
		};
	});

	it('uses non-overlapping prefixes for production and development', () => {
		const production = getStoragePrefix('prod');
		const development = getStoragePrefix('dev');
		const env = import.meta.env.VITE_ENV ?? (import.meta.env.DEV ? 'dev' : 'prod');

		expect(production).toBe('alikvsalex_');
		expect(development).toBe('alikvsalex-dev_');
		expect(development.startsWith(production)).toBe(false);
		expect(STORAGE_PREFIX).toBe(getStoragePrefix(env));
	});

	it('namespaces keys with STORAGE_PREFIX', () => {
		expect(storage.set('save_state', '1000')).toBe(true);
		expect(mockStore[STORAGE_PREFIX + 'save_state']).toBe('1000');
		expect(storage.get('save_state')).toBe('1000');
	});

	it('validates JSON and rejects missing, malformed, or wrong-shaped values', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		expect(storage.getJSON('loadout', isSaveSummary)).toBeNull();
		mockStore[STORAGE_PREFIX + 'loadout'] = 'invalid{json';
		expect(storage.getJSON('loadout', isSaveSummary)).toBeNull();
		mockStore[STORAGE_PREFIX + 'loadout'] = '{"wave":"5","credits":350}';
		expect(storage.getJSON('loadout', isSaveSummary)).toBeNull();
	});

	it('serializes and deserializes validated JSON', () => {
		const payload = { wave: 5, credits: 350 };
		expect(storage.setJSON('loadout', payload)).toBe(true);
		expect(storage.getJSON('loadout', isSaveSummary)).toEqual(payload);
	});

	it('clear removes only keys with the active prefix', () => {
		mockStore[STORAGE_PREFIX + 'save_state'] = 'owned';
		mockStore[STORAGE_PREFIX + 'settings_locale'] = 'uk';
		const otherEnvironment = getStoragePrefix(STORAGE_PREFIX === 'alikvsalex_' ? 'dev' : 'prod');
		mockStore[otherEnvironment + 'save_state'] = 'keep';
		mockStore['other_project_key'] = 'keep_me';

		expect(storage.clear()).toBe(2);
		expect(mockStore[STORAGE_PREFIX + 'save_state']).toBeUndefined();
		expect(mockStore[STORAGE_PREFIX + 'settings_locale']).toBeUndefined();
		expect(mockStore[otherEnvironment + 'save_state']).toBe('keep');
		expect(mockStore['other_project_key']).toBe('keep_me');
	});

	it('isolates session storage under the active environment prefix', () => {
		expect(sessionStore.set('settings_locale', 'en')).toBe(true);
		expect(sessionMock[STORAGE_PREFIX + 'settings_locale']).toBe('en');
		expect(sessionStore.get('settings_locale')).toBe('en');
		expect(sessionStore.clear()).toBe(1);
	});

	it('reports write failures without throwing', () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const throwingStorage = {
			getItem: () => null,
			setItem: () => {
				throw new DOMException('quota exceeded', 'QuotaExceededError');
			},
			removeItem: () => {},
			get length() {
				return 0;
			},
			key: () => null
		};
		(globalThis as unknown as { window: { localStorage: unknown } }).window.localStorage =
			throwingStorage;

		expect(storage.set('save_state', 'value')).toBe(false);
	});
});
