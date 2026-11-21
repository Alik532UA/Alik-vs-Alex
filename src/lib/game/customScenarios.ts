/**
 * Custom Scenarios & Sandbox Level Generator (SCALABILITY-v10).
 * Allows community level creation, custom wave modifier scaling, and JSON schema validation.
 */
import type { CustomLevelDefinition, LevelWaveConfig } from './levelSchema';
import type { TowerId } from './types';

export interface ScenarioModifier {
	enemyHpMultiplier: number;
	enemySpeedMultiplier: number;
	creditsMultiplier: number;
	customWaves?: LevelWaveConfig[];
	restrictedTowers?: TowerId[];
}

export const SCENARIO_PRESETS: Record<string, ScenarioModifier> = {
	standard: {
		enemyHpMultiplier: 1.0,
		enemySpeedMultiplier: 1.0,
		creditsMultiplier: 1.0
	},
	swarm_blitz: {
		enemyHpMultiplier: 0.7,
		enemySpeedMultiplier: 1.4,
		creditsMultiplier: 1.3
	},
	iron_golem: {
		enemyHpMultiplier: 2.2,
		enemySpeedMultiplier: 0.8,
		creditsMultiplier: 1.5
	},
	sandbox: {
		enemyHpMultiplier: 1.0,
		enemySpeedMultiplier: 1.0,
		creditsMultiplier: 10.0
	}
};

export function createCustomScenario(
	baseLevel: CustomLevelDefinition,
	modifier: ScenarioModifier
): CustomLevelDefinition {
	const modifiedWaves: LevelWaveConfig[] = (modifier.customWaves || baseLevel.waves).map(
		(wave) => ({
			...wave,
			rewardCredits: Math.round(wave.rewardCredits * modifier.creditsMultiplier),
			enemies: wave.enemies.map((e) => ({
				...e,
				count: Math.max(1, Math.round(e.count * (modifier.enemyHpMultiplier < 1 ? 1.5 : 1)))
			}))
		})
	);

	return {
		...baseLevel,
		id: `${baseLevel.id}_custom_${Date.now()}`,
		title: `${baseLevel.title} (Custom)`,
		startingCredits: Math.round(baseLevel.startingCredits * modifier.creditsMultiplier),
		waves: modifiedWaves,
		allowedTowers: modifier.restrictedTowers || baseLevel.allowedTowers
	};
}

export function exportScenarioToJson(level: CustomLevelDefinition): string {
	return JSON.stringify(level, null, 2);
}

export function importScenarioFromJson(rawJson: string): CustomLevelDefinition {
	const parsed = JSON.parse(rawJson);
	if (!parsed || typeof parsed !== 'object' || !parsed.id || !Array.isArray(parsed.waves)) {
		throw new Error('Invalid custom scenario format: missing id or waves array.');
	}
	return parsed as CustomLevelDefinition;
}
