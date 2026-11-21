import { describe, it, expect } from 'vitest';
import {
	SCENARIO_PRESETS,
	createCustomScenario,
	exportScenarioToJson,
	importScenarioFromJson
} from './customScenarios';
import type { CustomLevelDefinition } from './levelSchema';

describe('Custom Scenarios & Extensibility (SCALABILITY-v10)', () => {
	const sampleLevel: CustomLevelDefinition = {
		id: 'level_test',
		title: 'Test Map',
		difficulty: 'normal',
		gridWidth: 16,
		gridHeight: 12,
		pathWaypoints: [
			{ x: 0, y: 5 },
			{ x: 15, y: 5 }
		],
		startingCredits: 200,
		startingLives: 20,
		waves: [
			{
				waveNumber: 1,
				rewardCredits: 50,
				enemies: [{ type: 'runner', count: 5, intervalMs: 1000 }]
			}
		]
	};

	it('створює кастомний сценарій із масштабованими нагородами та кредитами', () => {
		const custom = createCustomScenario(sampleLevel, SCENARIO_PRESETS.sandbox);
		expect(custom.startingCredits).toBe(2000);
		expect(custom.waves[0].rewardCredits).toBe(500);
	});

	it('експортує та імпортує сценарій через JSON без втрати даних', () => {
		const json = exportScenarioToJson(sampleLevel);
		const imported = importScenarioFromJson(json);
		expect(imported.id).toBe(sampleLevel.id);
		expect(imported.waves.length).toBe(sampleLevel.waves.length);
	});

	it('кидає помилку при імпорті невалідного JSON', () => {
		expect(() => importScenarioFromJson('{}')).toThrow();
		expect(() => importScenarioFromJson('invalid json')).toThrow();
	});
});
