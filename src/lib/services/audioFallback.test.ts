import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AudioEventBus, type SoundEvent } from './audioFallback.js';

describe('AudioEventBus (Decoupled Audio & Graceful Fallback)', () => {
	let audioBus: AudioEventBus;

	beforeEach(() => {
		audioBus = AudioEventBus.getInstance();
		audioBus.reset();
	});

	it('should dispatch events to registered sound handlers', () => {
		const handler = vi.fn();
		const unsub = audioBus.subscribe('TOWER_PLACE', handler);

		const emitted = audioBus.emit('TOWER_PLACE');
		expect(emitted).toBe(true);
		expect(handler).toHaveBeenCalledTimes(1);
		expect(handler).toHaveBeenCalledWith('TOWER_PLACE', expect.any(Number));

		unsub();
		audioBus.emit('TOWER_PLACE');
		expect(handler).toHaveBeenCalledTimes(1);
	});

	it('should dispatch to global subscribers regardless of event type', () => {
		const globalHandler = vi.fn();
		audioBus.subscribeAll(globalHandler);

		audioBus.emit('ENEMY_HIT');
		audioBus.emit('ENEMY_DEATH');
		audioBus.emit('VICTORY');

		expect(globalHandler).toHaveBeenCalledTimes(3);
	});

	it('should mute sound when muted flag is set', () => {
		const handler = vi.fn();
		audioBus.subscribe('WAVE_START', handler);

		audioBus.setMuted(true);
		const emitted = audioBus.emit('WAVE_START');

		expect(emitted).toBe(false);
		expect(handler).not.toHaveBeenCalled();
	});

	it('should clamp master volume within range [0, 1]', () => {
		audioBus.setMasterVolume(1.5);
		expect(audioBus.config.masterVolume).toBe(1.0);

		audioBus.setMasterVolume(-0.2);
		expect(audioBus.config.masterVolume).toBe(0.0);
	});

	it('should not throw if a subscriber throws an error', () => {
		const faultyHandler = vi.fn().mockImplementation(() => {
			throw new Error('Web Audio Context locked');
		});
		const goodHandler = vi.fn();

		audioBus.subscribe('BASE_DAMAGE', faultyHandler);
		audioBus.subscribe('BASE_DAMAGE', goodHandler);

		expect(() => audioBus.emit('BASE_DAMAGE')).not.toThrow();
		expect(goodHandler).toHaveBeenCalledTimes(1);
	});
});
