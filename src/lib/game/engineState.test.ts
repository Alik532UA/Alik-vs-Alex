import { describe, it, expect, beforeEach } from 'vitest';
import { GameStateMachine, type StateTransitionContext } from './stateMachine.js';

describe('GameStateMachine (Lifecycle & Transition Verification)', () => {
	let sm: GameStateMachine;
	const defaultContext: StateTransitionContext = {
		currentWave: 1,
		totalWaves: 5,
		baseHealth: 100,
		activeEnemiesCount: 0
	};

	beforeEach(() => {
		sm = new GameStateMachine('IDLE');
	});

	it('should start in IDLE state', () => {
		expect(sm.currentState).toBe('IDLE');
		expect(sm.isWaveRunning).toBe(false);
		expect(sm.isGameOver).toBe(false);
	});

	it('should transition from IDLE to PREPARING on START_PREPARATION', () => {
		const transitioned = sm.transition('START_PREPARATION', defaultContext);
		expect(transitioned).toBe(true);
		expect(sm.currentState).toBe('PREPARING');
		expect(sm.canInteract).toBe(true);
	});

	it('should transition from PREPARING to WAVE_ACTIVE on START_WAVE', () => {
		sm.transition('START_PREPARATION', defaultContext);
		const transitioned = sm.transition('START_WAVE', defaultContext);
		expect(transitioned).toBe(true);
		expect(sm.currentState).toBe('WAVE_ACTIVE');
		expect(sm.isWaveRunning).toBe(true);
	});

	it('should allow PAUSE and RESUME only during WAVE_ACTIVE', () => {
		// Cannot pause from IDLE
		expect(sm.transition('PAUSE', defaultContext)).toBe(false);

		// Start wave
		sm.transition('START_PREPARATION', defaultContext);
		sm.transition('START_WAVE', defaultContext);

		// Pause
		expect(sm.transition('PAUSE', defaultContext)).toBe(true);
		expect(sm.currentState).toBe('PAUSED');
		expect(sm.isWaveRunning).toBe(false);

		// Resume
		expect(sm.transition('RESUME', defaultContext)).toBe(true);
		expect(sm.currentState).toBe('WAVE_ACTIVE');
		expect(sm.isWaveRunning).toBe(true);
	});

	it('should transition to WAVE_COMPLETED if enemies are 0 and waves remain', () => {
		sm.transition('START_PREPARATION', defaultContext);
		sm.transition('START_WAVE', defaultContext);

		const waveContext: StateTransitionContext = {
			currentWave: 2,
			totalWaves: 5,
			baseHealth: 80,
			activeEnemiesCount: 0
		};

		const transitioned = sm.transition('COMPLETE_WAVE', waveContext);
		expect(transitioned).toBe(true);
		expect(sm.currentState).toBe('WAVE_COMPLETED');
		expect(sm.isGameOver).toBe(false);
	});

	it('should transition to VICTORY when final wave is cleared with base intact', () => {
		sm.transition('START_PREPARATION', defaultContext);
		sm.transition('START_WAVE', defaultContext);

		const victoryContext: StateTransitionContext = {
			currentWave: 5,
			totalWaves: 5,
			baseHealth: 50,
			activeEnemiesCount: 0
		};

		const transitioned = sm.transition('COMPLETE_WAVE', victoryContext);
		expect(transitioned).toBe(true);
		expect(sm.currentState).toBe('VICTORY');
		expect(sm.isGameOver).toBe(true);
	});

	it('should transition to DEFEAT when base health falls to 0', () => {
		sm.transition('START_PREPARATION', defaultContext);
		sm.transition('START_WAVE', defaultContext);

		const defeatContext: StateTransitionContext = {
			currentWave: 3,
			totalWaves: 5,
			baseHealth: 0,
			activeEnemiesCount: 4
		};

		const transitioned = sm.transition('TRIGGER_DEFEAT', defeatContext);
		expect(transitioned).toBe(true);
		expect(sm.currentState).toBe('DEFEAT');
		expect(sm.isGameOver).toBe(true);
	});

	it('should notify subscribers on state change', () => {
		const transitions: { from: string; to: string }[] = [];
		const unsub = sm.subscribe((from, to) => {
			transitions.push({ from, to });
		});

		sm.transition('START_PREPARATION', defaultContext);
		sm.transition('START_WAVE', defaultContext);

		expect(transitions.length).toBe(2);
		expect(transitions[0]).toEqual({ from: 'IDLE', to: 'PREPARING' });
		expect(transitions[1]).toEqual({ from: 'PREPARING', to: 'WAVE_ACTIVE' });

		unsub();
		sm.transition('RESET', defaultContext);
		expect(transitions.length).toBe(2); // no new notifications after unsub
	});
});
