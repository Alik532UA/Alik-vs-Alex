/**
 * Safe Storage Facade (STORAGE-NAMESPACE-v10 § 2 & § 5).
 * Never throws on SecurityError or QuotaExceededError. Namespaces keys with STORAGE_PREFIX.
 */
import { STORAGE_PREFIX } from './storagePrefix';

export { STORAGE_PREFIX };

export type StorageKey = 'save_state' | 'loadout' | 'settings_locale' | 'stale_reload';

type StorageArea = 'localStorage' | 'sessionStorage';

function report(area: StorageArea, operation: string, key: string, error: unknown): void {
	console.warn(`[storage] ${area} ${operation} failed for "${key}"`, error);
}

function createStore(area: StorageArea) {
	let available = true;

	function open(): Storage | null {
		if (typeof window === 'undefined' || !available) return null;
		try {
			return window[area];
		} catch (error) {
			available = false;
			report(area, 'access', '*', error);
			return null;
		}
	}

	const store = {
		get(key: StorageKey): string | null {
			const s = open();
			if (!s) return null;
			try {
				return s.getItem(STORAGE_PREFIX + key);
			} catch (error) {
				report(area, 'read', key, error);
				return null;
			}
		},

		set(key: StorageKey, value: string): boolean {
			const s = open();
			if (!s) return false;
			try {
				s.setItem(STORAGE_PREFIX + key, value);
				return true;
			} catch (error) {
				report(area, 'write', key, error);
				return false;
			}
		},

		remove(key: StorageKey): boolean {
			const s = open();
			if (!s) return false;
			try {
				s.removeItem(STORAGE_PREFIX + key);
				return true;
			} catch (error) {
				report(area, 'remove', key, error);
				return false;
			}
		},

		getJSON<T>(key: StorageKey, isValid: (value: unknown) => value is T): T | null {
			const raw = store.get(key);
			if (raw === null) return null;
			try {
				const value: unknown = JSON.parse(raw);
				return isValid(value) ? value : null;
			} catch (error) {
				report(area, 'JSON read', key, error);
				return null;
			}
		},

		setJSON(key: StorageKey, value: unknown): boolean {
			try {
				const raw = JSON.stringify(value);
				if (typeof raw !== 'string') {
					report(area, 'JSON write', key, new TypeError('Value is not JSON-serializable'));
					return false;
				}
				return store.set(key, raw);
			} catch (error) {
				report(area, 'JSON write', key, error);
				return false;
			}
		},

		clear(): number {
			const s = open();
			if (!s) return 0;
			try {
				const keysToRemove: string[] = [];
				for (let i = 0; i < s.length; i++) {
					const k = s.key(i);
					if (k?.startsWith(STORAGE_PREFIX)) {
						keysToRemove.push(k);
					}
				}
				for (const k of keysToRemove) {
					s.removeItem(k);
				}
				return keysToRemove.length;
			} catch (error) {
				report(area, 'clear', STORAGE_PREFIX, error);
				return 0;
			}
		}
	};

	return store;
}

export const storage = createStore('localStorage');
export const sessionStore = createStore('sessionStorage');
