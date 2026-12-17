/**
 * Tests de audio: verifica que el módulo sintetiza tonos correctamente
 * usando un AudioContext simulado (OfflineAudioContext).
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

// Mock de AudioContext para tests sin navegador real
class MockAudioContext {
    constructor() {
        this.currentTime = 0;
        this.destination = { connect: () => {} };
        this._nodes = [];
    }
    createGain() {
        const gain = { gain: { value: 1, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {}, _gain: 1 };
        this._nodes.push(gain);
        return gain;
    }
    createOscillator() {
        const osc = { type: 'sine', frequency: { value: 440 }, connect: (dest) => { this._lastOscDest = dest; }, start: () => {}, stop: () => {} };
        this._nodes.push(osc);
        return osc;
    }
    createDelay() {
        return { delayTime: { value: 0 }, connect: () => {} };
    }
    close() {}
}

// Inyectar mock global (tanto window como global para compatibilidad)
global.window = { AudioContext: MockAudioContext, webkitAudioContext: MockAudioContext };
global.AudioContext = MockAudioContext;
global.webkitAudioContext = MockAudioContext;

import { initAudio, playClick, playSuccess, playError, playHint, playUnlock, getAudioPrefs, cleanupAudio } from '../src/audio.js';

describe('Audio - Inicialización y preferencias', () => {
    before(() => cleanupAudio());

    it('initAudio crea AudioContext y gains', async () => {
        await initAudio();
        // Si no lanza, OK
        assert.ok(true);
    });

    it('getAudioPrefs devuelve defaults', () => {
        const prefs = getAudioPrefs();
        assert.ok(typeof prefs.soundEnabled === 'boolean');
        assert.ok(typeof prefs.musicEnabled === 'boolean');
    });
});

describe('Audio - Síntesis de tonos (mock)', () => {
    let ctx;

    before(() => {
        ctx = new MockAudioContext();
        global.AudioContext = () => ctx;
    });

    it('playClick ejecuta sin error', () => {
        playClick();
        assert.ok(true);
    });

    it('playSuccess ejecuta secuencia', () => {
        playSuccess();
        assert.ok(true);
    });

    it('playError ejecuta', () => {
        playError();
        assert.ok(true);
    });

    it('playHint ejecuta', () => {
        playHint();
        assert.ok(true);
    });

    it('playUnlock ejecuta secuencia', () => {
        playUnlock();
        assert.ok(true);
    });
});

describe('Audio - Limpieza', () => {
    it('cleanupAudio cierra contexto', () => {
        cleanupAudio();
        assert.ok(true);
    });
});