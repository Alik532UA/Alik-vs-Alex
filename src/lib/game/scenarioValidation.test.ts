import { describe, it, expect, beforeEach } from 'vitest';
import { ScenarioRegistry, type ScenarioMetadata } from './scenarioRegistry.js';
import type { CustomLevelDefinition } from './levelSchema.js';

describe('ScenarioRegistry & Extensibility Verification', () => {
	let registry: ScenarioRegistry;

	const validScenario: CustomLevelDefinition = {
		id: 'test-scenario-1',
		title: 'Defend the Gateway',
		difficulty: 'normal',
		gridWidth: 10,
		gridHeight: 10,
		pathWaypoints: [
			{ x: 0, y: 0 },
			{ x: 5, y: 5 }
		],
		startingCredits: 200,
		startingLives: 100,
		waves: [
			{
				waveNumber: 1,
				rewardCredits: 50,
				enemies: [
					{ type: 'runner', count: 5, intervalMs: 1500 },
					{ type: 'heavy_rhino', count: 2, intervalMs: 2000 }
				]
			},
			{
				waveNumber: 2,
				rewardCredits: 100,
				enemies: [
					{ type: 'runner', count: 10, intervalMs: 1200 },
					{ type: 'broodmother', count: 1, intervalMs: 3000 }
				]
			}
		]
	};

	const validMeta: ScenarioMetadata = {
		id: 'test-scenario-1',
		title: 'Defend the Gateway',
		description: 'A tactical defensive challenge',
		version: '1.0.0',
		difficultyRating: 'MEDIUM',
		isCustom: true,
		tags: ['tactics', 'boss']
	};

	beforeEach(() => {
		registry = ScenarioRegistry.getInstance();
		registry.clearCustom();
	});

	it('should successfully register a valid custom scenario', () => {
		const success = registry.register(validMeta, validScenario);
		expect(success).toBe(true);
		expect(registry.has('test-scenario-1')).toBe(true);

		const fetched = registry.get('test-scenario-1');
		expect(fetched).toBeDefined();
		expect(fetched?.title).toBe('Defend the Gateway');
	});

	it('should reject malformed scenarios with empty waves', () => {
		const badScenario: CustomLevelDefinition = {
			id: 'bad-scenario',
			title: 'Bad',
			difficulty: 'easy',
			gridWidth: 10,
			gridHeight: 10,
			pathWaypoints: [],
			startingCredits: 100,
			startingLives: 100,
			waves: []
		};

		const meta: ScenarioMetadata = {
			id: 'bad-scenario',
			title: 'Bad',
			description: 'Broken',
			version: '1.0.0',
			difficultyRating: 'EASY',
			isCustom: true,
			tags: []
		};

		const success = registry.register(meta, badScenario);
		expect(success).toBe(false);
		expect(registry.has('bad-scenario')).toBe(false);
	});

	it('should correctly calculate difficulty scaling multiplier', () => {
		const mult0 = registry.calculateDifficultyMultiplier(0);
		const mult1 = registry.calculateDifficultyMultiplier(1);
		const mult5 = registry.calculateDifficultyMultiplier(5);
		const mult10 = registry.calculateDifficultyMultiplier(10);

		expect(mult0).toBe(1.0);
		expect(mult1).toBeGreaterThan(mult0);
		expect(mult5).toBeGreaterThan(mult1);
		expect(mult10).toBeGreaterThan(mult5);
	});

	it('should scale scenario enemies count dynamically based on wave progression', () => {
		const scaled = registry.scaleScenarioDifficulty(validScenario, 5);
		expect(scaled.id).toContain('wave-5');

		const origEnemyCount = validScenario.waves[0].enemies[0].count;
		const scaledEnemyCount = scaled.waves[0].enemies[0].count;
		expect(scaledEnemyCount).toBeGreaterThan(origEnemyCount);
	});
});
