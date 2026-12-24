import { beforeEach, describe, expect, it } from 'vitest';
import { MISSION_01 } from './configs';
import { TDGameEngine } from './engine';
import { game } from './state.svelte';

const STEP = 0.05;

let engine: TDGameEngine;

function run(seconds: number, onTick?: () => void) {
	const ticks = Math.round(seconds / STEP);
	for (let i = 0; i < ticks; i++) {
		engine.update(STEP);
		onTick?.();
	}
}

beforeEach(() => {
	game.applyPreset('balance');
	game.startMission();
	engine = new TDGameEngine();
	// Heroes shoot on their own; tests that need them add them back
	engine.heroes = [];
});

describe('Early wave call', () => {
	it('starts the next wave at once instead of queueing it behind the current one', () => {
		engine.callNextWave();
		run(1);
		engine.callNextWave(true);

		const seen = new Set<number>();
		let biggestBurst = 0;
		run(1, () => {
			const fresh = engine.enemies.filter((e) => !seen.has(e.uid));
			fresh.forEach((e) => seen.add(e.uid));
		});
		// Wave 1 at 0 s and 1.4 s, wave 2 at 1 s
		expect(seen.size).toBe(3);

		run(9, () => {
			const fresh = engine.enemies.filter((e) => !seen.has(e.uid));
			fresh.forEach((e) => seen.add(e.uid));
			biggestBurst = Math.max(biggestBurst, fresh.length);
		});
		expect(biggestBurst).toBeLessThanOrEqual(2);

		const expected =
			MISSION_01.waves[0].groups.reduce((sum, g) => sum + g.count, 0) +
			MISSION_01.waves[1].groups.reduce((sum, g) => sum + g.count, 0);
		run(5, () => engine.enemies.forEach((e) => seen.add(e.uid)));
		expect(seen.size).toBe(expected);
	});
});
