/**
 * Decoupled Audio Event Bus & Graceful Fallback Handler
 * Prevents audio exceptions when user interaction hasn't unlocked AudioContext
 * or when Web Audio API is restricted/unavailable.
 */

export type SoundEvent = 
	| 'TOWER_PLACE' 
	| 'TOWER_UPGRADE' 
	| 'TOWER_SELL' 
	| 'ENEMY_HIT' 
	| 'ENEMY_DEATH' 
	| 'BASE_DAMAGE' 
	| 'WAVE_START' 
	| 'VICTORY' 
	| 'DEFEAT'
	| 'UI_CLICK';

export interface AudioConfig {
	masterVolume: number;
	sfxVolume: number;
	musicVolume: number;
	muted: boolean;
}

export type SoundHandler = (event: SoundEvent, volume: number) => void;

export class AudioEventBus {
	private static _instance: AudioEventBus;
	private _config: AudioConfig = {
		masterVolume: 0.8,
		sfxVolume: 0.8,
		musicVolume: 0.5,
		muted: false
	};
	private _handlers: Map<SoundEvent, Set<SoundHandler>> = new Map();
	private _globalSubscribers: Set<SoundHandler> = new Set();
	private _isUnlocked: boolean = false;
	private _unlockedListenersAttached: boolean = false;

	private constructor() {
		this.attachUnlockListeners();
	}

	static getInstance(): AudioEventBus {
		if (!this._instance) {
			this._instance = new AudioEventBus();
		}
		return this._instance;
	}

	get config(): Readonly<AudioConfig> {
		return { ...this._config };
	}

	get isUnlocked(): boolean {
		return this._isUnlocked;
	}

	setMasterVolume(vol: number): void {
		this._config.masterVolume = Math.max(0, Math.min(1, vol));
	}

	setSfxVolume(vol: number): void {
		this._config.sfxVolume = Math.max(0, Math.min(1, vol));
	}

	setMuted(muted: boolean): void {
		this._config.muted = muted;
	}

	toggleMute(): boolean {
		this._config.muted = !this._config.muted;
		return this._config.muted;
	}

	subscribe(event: SoundEvent, handler: SoundHandler): () => void {
		if (!this._handlers.has(event)) {
			this._handlers.set(event, new Set());
		}
		this._handlers.get(event)!.add(handler);
		return () => this._handlers.get(event)?.delete(handler);
	}

	subscribeAll(handler: SoundHandler): () => void {
		this._globalSubscribers.add(handler);
		return () => this._globalSubscribers.delete(handler);
	}

	emit(event: SoundEvent): boolean {
		if (this._config.muted || this._config.masterVolume <= 0 || this._config.sfxVolume <= 0) {
			return false;
		}

		const effectiveVolume = this._config.masterVolume * this._config.sfxVolume;

		const handlers = this._handlers.get(event);
		if (handlers) {
			for (const h of handlers) {
				try {
					h(event, effectiveVolume);
				} catch (e) {
					console.warn('[AudioEventBus] Handler execution error:', e);
				}
			}
		}

		for (const gh of this._globalSubscribers) {
			try {
				gh(event, effectiveVolume);
			} catch (e) {
				console.warn('[AudioEventBus] Global handler execution error:', e);
			}
		}

		return true;
	}

	private attachUnlockListeners(): void {
		if (typeof window === 'undefined' || this._unlockedListenersAttached) return;
		this._unlockedListenersAttached = true;

		const unlock = () => {
			this._isUnlocked = true;
			window.removeEventListener('click', unlock);
			window.removeEventListener('keydown', unlock);
			window.removeEventListener('touchstart', unlock);
		};

		window.addEventListener('click', unlock, { once: true, passive: true });
		window.addEventListener('keydown', unlock, { once: true, passive: true });
		window.addEventListener('touchstart', unlock, { once: true, passive: true });
	}

	// Method to manually mark as unlocked in testing environments
	markUnlockedForTesting(): void {
		this._isUnlocked = true;
	}

	reset(): void {
		this._handlers.clear();
		this._globalSubscribers.clear();
		this._config = {
			masterVolume: 0.8,
			sfxVolume: 0.8,
			musicVolume: 0.5,
			muted: false
		};
	}
}
