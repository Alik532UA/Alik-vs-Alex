import type { CustomLevelDefinition, LevelWaveConfig } from './levelSchema.js';

export interface ScenarioMetadata {
	id: string;
	title: string;
	description: string;
	author?: string;
	version: string;
	difficultyRating: 'EASY' | 'MEDIUM' | 'HARD' | 'NIGHTMARE';
	isCustom: boolean;
	tags: string[];
}

export interface RegisteredScenario extends ScenarioMetadata {
	scenario: CustomLevelDefinition;
}

export class ScenarioRegistry {
	private static _instance: ScenarioRegistry;
	private _scenarios: Map<string, RegisteredScenario> = new Map();

	private constructor() {}

	static getInstance(): ScenarioRegistry {
		if (!this._instance) {
			this._instance = new ScenarioRegistry();
		}
		return this._instance;
	}

	register(metadata: ScenarioMetadata, scenario: CustomLevelDefinition): boolean {
		const validation = this.validateScenario(scenario);
		if (!validation.valid) {
			console.error(
				`[ScenarioRegistry] Failed to register scenario ${metadata.id}:`,
				validation.errors
			);
			return false;
		}

		this._scenarios.set(metadata.id, {
			...metadata,
			scenario
		});
		return true;
	}

	get(id: string): RegisteredScenario | undefined {
		return this._scenarios.get(id);
	}

	has(id: string): boolean {
		return this._scenarios.has(id);
	}

	list(): ScenarioMetadata[] {
		return Array.from(this._scenarios.values()).map(({ scenario: _, ...meta }) => meta);
	}

	remove(id: string): boolean {
		return this._scenarios.delete(id);
	}

	clearCustom(): void {
		for (const [id, s] of this._scenarios.entries()) {
			if (s.isCustom) {
				this._scenarios.delete(id);
			}
		}
	}

	validateScenario(scenario: CustomLevelDefinition): { valid: boolean; errors: string[] } {
		const errors: string[] = [];

		if (!scenario.id || typeof scenario.id !== 'string') {
			errors.push('Scenario ID is required and must be a string');
		}

		if (!scenario.waves || !Array.isArray(scenario.waves) || scenario.waves.length === 0) {
			errors.push('Scenario must contain at least 1 wave');
		} else {
			scenario.waves.forEach((wave: LevelWaveConfig, idx: number) => {
				if (!wave.enemies || !Array.isArray(wave.enemies) || wave.enemies.length === 0) {
					errors.push(`Wave ${idx + 1} has no enemy definitions`);
				}
				if (typeof wave.waveNumber !== 'number' || wave.waveNumber <= 0) {
					errors.push(`Wave ${idx + 1} has invalid waveNumber (must be > 0)`);
				}
			});
		}

		if (typeof scenario.startingCredits === 'number' && scenario.startingCredits < 0) {
			errors.push('Starting credits cannot be negative');
		}

		if (typeof scenario.startingLives === 'number' && scenario.startingLives <= 0) {
			errors.push('Starting lives must be greater than 0');
		}

		return {
			valid: errors.length === 0,
			errors
		};
	}

	/**
	 * Dynamic difficulty scaler for endless or custom challenge progression
	 */
	calculateDifficultyMultiplier(waveIndex: number, baseMultiplier: number = 1.0): number {
		if (waveIndex <= 0) return baseMultiplier;
		const growthFactor = 1 + Math.log10(waveIndex + 1) * 0.4 + waveIndex * 0.05;
		return Math.round(baseMultiplier * growthFactor * 100) / 100;
	}

	scaleScenarioDifficulty(
		scenario: CustomLevelDefinition,
		waveIndex: number
	): CustomLevelDefinition {
		const multiplier = this.calculateDifficultyMultiplier(waveIndex);
		return {
			...scenario,
			id: `${scenario.id}-wave-${waveIndex}`,
			waves: scenario.waves.map((w: LevelWaveConfig) => ({
				...w,
				enemies: w.enemies.map((e) => ({
					...e,
					count: Math.max(1, Math.round(e.count * multiplier))
				}))
			}))
		};
	}
}
