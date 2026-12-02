/**
 * Game Lifecycle State Machine
 * Formalizes transition states, guards, and lifecycle hooks for TDGameEngine
 */

export type GameLifecycleState =
	'IDLE' | 'PREPARING' | 'WAVE_ACTIVE' | 'WAVE_COMPLETED' | 'PAUSED' | 'VICTORY' | 'DEFEAT';

export type GameEvent =
	| 'INIT'
	| 'START_PREPARATION'
	| 'START_WAVE'
	| 'COMPLETE_WAVE'
	| 'PAUSE'
	| 'RESUME'
	| 'TRIGGER_VICTORY'
	| 'TRIGGER_DEFEAT'
	| 'RESET';

export interface StateTransitionContext {
	currentWave: number;
	totalWaves: number;
	baseHealth: number;
	activeEnemiesCount: number;
}

export type StateChangeSubscriber = (
	from: GameLifecycleState,
	to: GameLifecycleState,
	context: StateTransitionContext
) => void;

export class GameStateMachine {
	private _state: GameLifecycleState = 'IDLE';
	private _subscribers: Set<StateChangeSubscriber> = new Set();
	private _history: { from: GameLifecycleState; to: GameLifecycleState; timestamp: number }[] = [];

	constructor(initialState: GameLifecycleState = 'IDLE') {
		this._state = initialState;
	}

	get currentState(): GameLifecycleState {
		return this._state;
	}

	get isWaveRunning(): boolean {
		return this._state === 'WAVE_ACTIVE';
	}

	get isGameOver(): boolean {
		return this._state === 'VICTORY' || this._state === 'DEFEAT';
	}

	get canInteract(): boolean {
		return (
			this._state === 'PREPARING' ||
			this._state === 'WAVE_ACTIVE' ||
			this._state === 'WAVE_COMPLETED'
		);
	}

	subscribe(subscriber: StateChangeSubscriber): () => void {
		this._subscribers.add(subscriber);
		return () => this._subscribers.delete(subscriber);
	}

	transition(event: GameEvent, context: StateTransitionContext): boolean {
		const nextState = this.resolveNextState(event, context);
		if (!nextState || nextState === this._state) {
			return false;
		}

		const previous = this._state;
		this._state = nextState;
		this._history.push({ from: previous, to: nextState, timestamp: Date.now() });

		// Notify subscribers
		for (const sub of this._subscribers) {
			try {
				sub(previous, nextState, context);
			} catch (err) {
				console.error('[GameStateMachine] subscriber error:', err);
			}
		}

		return true;
	}

	private resolveNextState(
		event: GameEvent,
		ctx: StateTransitionContext
	): GameLifecycleState | null {
		switch (event) {
			case 'INIT':
				return 'IDLE';

			case 'START_PREPARATION':
				if (this._state === 'IDLE' || this._state === 'WAVE_COMPLETED') {
					return 'PREPARING';
				}
				return null;

			case 'START_WAVE':
				if (this._state === 'PREPARING' || this._state === 'IDLE') {
					return 'WAVE_ACTIVE';
				}
				return null;

			case 'COMPLETE_WAVE':
				if (this._state === 'WAVE_ACTIVE' && ctx.activeEnemiesCount === 0) {
					if (ctx.currentWave >= ctx.totalWaves && ctx.baseHealth > 0) {
						return 'VICTORY';
					}
					return 'WAVE_COMPLETED';
				}
				return null;

			case 'PAUSE':
				if (this._state === 'WAVE_ACTIVE') {
					return 'PAUSED';
				}
				return null;

			case 'RESUME':
				if (this._state === 'PAUSED') {
					return 'WAVE_ACTIVE';
				}
				return null;

			case 'TRIGGER_VICTORY':
				if (ctx.baseHealth > 0 && this._state !== 'DEFEAT') {
					return 'VICTORY';
				}
				return null;

			case 'TRIGGER_DEFEAT':
				if (ctx.baseHealth <= 0) {
					return 'DEFEAT';
				}
				return null;

			case 'RESET':
				return 'IDLE';

			default:
				return null;
		}
	}

	getTransitionHistory() {
		return [...this._history];
	}

	reset() {
		this._state = 'IDLE';
		this._history = [];
	}
}
