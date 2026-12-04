import { storage } from '$lib/services/storage';

export interface GameSaveData {
	version: number;
	highScore: number;
	wavesCompletedMax: number;
	unlockedHeroes: string[];
	totalCreditsEarned: number;
	settings: {
		sfxVolume: number;
		highContrast: boolean;
		fastForward: boolean;
	};
	updatedAt: string;
}

type PartialGameSaveData = {
	version?: number;
	highScore?: number;
	wavesCompletedMax?: number;
	unlockedHeroes?: string[];
	totalCreditsEarned?: number;
	settings?: Partial<GameSaveData['settings']>;
	updatedAt?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPartialSettings(value: unknown): value is Partial<GameSaveData['settings']> {
	if (!isRecord(value)) return false;
	return (
		(value.sfxVolume === undefined ||
			(typeof value.sfxVolume === 'number' &&
				Number.isFinite(value.sfxVolume) &&
				value.sfxVolume >= 0 &&
				value.sfxVolume <= 1)) &&
		(value.highContrast === undefined || typeof value.highContrast === 'boolean') &&
		(value.fastForward === undefined || typeof value.fastForward === 'boolean')
	);
}

function isPartialGameSaveData(value: unknown): value is PartialGameSaveData {
	if (!isRecord(value)) return false;
	return (
		(value.version === undefined ||
			(typeof value.version === 'number' && Number.isInteger(value.version))) &&
		(value.highScore === undefined ||
			(typeof value.highScore === 'number' &&
				Number.isInteger(value.highScore) &&
				value.highScore >= 0)) &&
		(value.wavesCompletedMax === undefined ||
			(typeof value.wavesCompletedMax === 'number' &&
				Number.isInteger(value.wavesCompletedMax) &&
				value.wavesCompletedMax >= 0)) &&
		(value.unlockedHeroes === undefined ||
			(Array.isArray(value.unlockedHeroes) &&
				value.unlockedHeroes.every((hero) => typeof hero === 'string'))) &&
		(value.totalCreditsEarned === undefined ||
			(typeof value.totalCreditsEarned === 'number' &&
				Number.isFinite(value.totalCreditsEarned) &&
				value.totalCreditsEarned >= 0)) &&
		(value.settings === undefined || isPartialSettings(value.settings)) &&
		(value.updatedAt === undefined || typeof value.updatedAt === 'string')
	);
}

const SAVE_KEY = 'save_state';
const CURRENT_SAVE_VERSION = 1;

export const defaultSaveData: GameSaveData = {
	version: CURRENT_SAVE_VERSION,
	highScore: 0,
	wavesCompletedMax: 0,
	unlockedHeroes: ['fastener_hero'],
	totalCreditsEarned: 0,
	settings: {
		sfxVolume: 0.8,
		highContrast: false,
		fastForward: false
	},
	updatedAt: new Date().toISOString()
};

/**
 * Manages game persistence under the environment-specific project namespace.
 */
export class GameSaveManager {
	public load(): GameSaveData {
		const parsed = storage.getJSON(SAVE_KEY, isPartialGameSaveData);
		if (!parsed) return { ...defaultSaveData };
		return {
			...defaultSaveData,
			...parsed,
			settings: {
				...defaultSaveData.settings,
				...(parsed.settings ?? {})
			}
		};
	}

	public save(data: Partial<GameSaveData>): boolean {
		const current = this.load();
		const merged: GameSaveData = {
			...current,
			...data,
			version: CURRENT_SAVE_VERSION,
			updatedAt: new Date().toISOString()
		};

		return storage.setJSON(SAVE_KEY, merged);
	}

	public reset(): boolean {
		return storage.setJSON(SAVE_KEY, defaultSaveData);
	}
}

export const saveManager = new GameSaveManager();
