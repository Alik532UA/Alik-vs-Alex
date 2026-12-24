import { beforeEach, describe, expect, it } from 'vitest';
import { ENEMIES, HEROES, MISSION_01 } from './configs';
import { TDGameEngine } from './engine';
import type { ActiveEnemy, ActiveHero, AlliedUnit } from './engine';
import { game } from './state.svelte';
import type { EnemyId, HeroId, Vec2 } from './types';

const STEP = 0.05;

let engine: TDGameEngine;

function run(seconds: number, onTick?: () => void) {
	const ticks = Math.round(seconds / STEP);
	for (let i = 0; i < ticks; i++) {
		engine.update(STEP);
		onTick?.();
	}
}

function spawnEnemy(type: EnemyId, pos?: Vec2, waypointIndex = 0): ActiveEnemy {
	const internals = engine as unknown as {
		spawnEnemy(type: EnemyId, pos?: Vec2, waypointIndex?: number): void;
	};
	internals.spawnEnemy(type, pos, waypointIndex);
	return engine.enemies[engine.enemies.length - 1];
}

function addUnit(pos: Vec2, overrides: Partial<AlliedUnit> = {}): AlliedUnit {
	const unit: AlliedUnit = {
		uid: 1000 + engine.units.length,
		parentSlotId: 's1',
		towerType: 'exosuit',
		towerLevel: 1,
		x: pos.x,
		y: pos.y,
		homeX: pos.x,
		homeY: pos.y,
		hp: 100_000,
		maxHp: 100_000,
		damage: 0,
		batteryTimer: 999,
		maxBattery: 999,
		deathShockDamage: 0,
		deathStunDuration: 0,
		attackTimer: 0,
		...overrides
	};
	engine.units.push(unit);
	return unit;
}

// A hero that never shoots, so the enemy survives long enough to act
function addHero(id: HeroId, pos: Vec2, overrides: Partial<ActiveHero> = {}): ActiveHero {
	const hero: ActiveHero = {
		id,
		x: pos.x,
		y: pos.y,
		targetX: pos.x,
		targetY: pos.y,
		hp: HEROES[id].hp,
		maxHp: HEROES[id].hp,
		respawnTimer: 0,
		attackTimer: 9999,
		abilityCooldownTimer: 0,
		buffTimer: 0,
		...overrides
	};
	engine.heroes.push(hero);
	return hero;
}

beforeEach(() => {
	game.applyPreset('balance');
	game.startMission();
	game.nextWaveCountdown = 9999; // waves start only when a test calls them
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

describe('Jumper', () => {
	// The first road segment runs right along y = 140
	const barrier = [
		{ x: 164, y: 140 },
		{ x: 143, y: 152 },
		{ x: 143, y: 128 }
	];

	it('leaps over a whole group of blockers', () => {
		barrier.forEach((pos) => addUnit(pos));
		const jumper = spawnEnemy('jumper', { x: 100, y: 140 });

		run(1);
		expect(jumper.blockedByUnitUid).not.toBeNull();
		expect(jumper.x).toBeLessThan(143);

		run(6);
		expect(jumper.x).toBeGreaterThan(200);
		expect(jumper.blockedByUnitUid).toBeNull();
	});

	it('is held by the next barrier until the jump recharges', () => {
		addUnit({ x: 100, y: 140 });
		addUnit({ x: 240, y: 140 });
		const jumper = spawnEnemy('jumper', { x: 90, y: 140 });
		jumper.jumpTimer = 0;

		run(3);
		expect(jumper.blockedByUnitUid).toBe(1001);
		run(4);
		expect(jumper.blockedByUnitUid).toBeNull();
	});

	it('does not let other ground enemies through', () => {
		barrier.forEach((pos) => addUnit(pos));
		const hound = spawnEnemy('pack_hound', { x: 100, y: 140 });
		run(10);
		expect(hound.blockedByUnitUid).not.toBeNull();
		expect(hound.x).toBeLessThan(143);
	});
});

describe('Enemy killed on the last waypoint', () => {
	const exit = MISSION_01.waypoints[MISSION_01.waypoints.length - 1];
	const lastIndex = MISSION_01.waypoints.length - 1;

	it('costs no lives when a robot shock kills it in the same tick', () => {
		// A spitter shoots from range and keeps walking, so it can die on the exit itself
		const spitter = spawnEnemy('spitter', exit, lastIndex);
		spitter.hp = 1;
		addUnit(
			{ x: exit.x - 60, y: exit.y },
			{ towerType: 'robot_line', hp: 1, deathShockDamage: 55 }
		);

		run(STEP);

		expect(engine.enemies).toHaveLength(0);
		expect(game.lives).toBe(MISSION_01.startingLives);
	});

	it('still costs lives when it survives', () => {
		spawnEnemy('spitter', exit, lastIndex);
		run(STEP);
		expect(game.lives).toBe(MISSION_01.startingLives - 1);
	});
});

describe('Hero damage', () => {
	const roadside = { x: 150, y: 160 };

	it('takes melee damage from a ground enemy that walks past', () => {
		const hero = addHero('laser_hero', roadside);
		const hound = spawnEnemy('pack_hound', { x: 100, y: 140 });
		run(3);
		expect(hound.x).toBeGreaterThan(200);
		const lost = hero.maxHp - hero.hp;
		expect(lost).toBeGreaterThanOrEqual(ENEMIES.pack_hound.damage);
		expect(lost).toBeLessThanOrEqual(ENEMIES.pack_hound.damage * 2);
	});

	it('is safe from enemies out of reach and from harmless air enemies', () => {
		const hero = addHero('laser_hero', { x: 150, y: 220 });
		spawnEnemy('pack_hound', { x: 100, y: 140 });
		run(3);
		expect(hero.hp).toBe(hero.maxHp);

		engine.enemies = [];
		const onRoad = addHero('fastener_hero', { x: 150, y: 140 });
		spawnEnemy('glider', { x: 100, y: 140 });
		run(3);
		expect(onRoad.hp).toBe(onRoad.maxHp);
	});

	it('is shot by a spitter, but allied units draw fire first', () => {
		const hero = addHero('laser_hero', { x: 150, y: 220 });
		const unit = addUnit({ x: 150, y: 60 });
		spawnEnemy('spitter', { x: 150, y: 140 });
		run(STEP);
		expect(unit.hp).toBe(unit.maxHp - ENEMIES.spitter.rangedDamage!);
		expect(hero.hp).toBe(hero.maxHp);

		engine.units = [];
		run(1.5);
		expect(hero.hp).toBe(hero.maxHp - ENEMIES.spitter.rangedDamage!);
	});

	it('is knocked out at zero health and returns at full health', () => {
		const hero = addHero('laser_hero', roadside, { hp: 5, buffTimer: 5 });
		spawnEnemy('pack_hound', { x: 140, y: 140 });
		run(STEP);
		expect(hero.hp).toBe(0);
		expect(hero.respawnTimer).toBeGreaterThan(HEROES.laser_hero.respawnTime - 1);

		engine.moveHero('laser_hero', { x: 500, y: 500 });
		engine.triggerHeroAbility('laser_hero');
		expect(hero.targetX).toBe(roadside.x);
		expect(hero.abilityCooldownTimer).toBe(0);

		// Enemies ignore a hero who is down
		run(2);
		expect(hero.hp).toBe(0);
		engine.enemies = [];
		run(HEROES.laser_hero.respawnTime);
		expect(hero.respawnTimer).toBe(0);
		expect(hero.hp).toBe(hero.maxHp);
	});
});
