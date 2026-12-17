/**
 * Verifica que cambiar las preferencias de audio no borre el progreso.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setMusicEnabled, setSfxEnabled } from '../src/audio.js';

function createStorage() {
    const data = new Map();
    return {
        getItem(key) {
            return data.has(key) ? data.get(key) : null;
        },
        setItem(key, value) {
            data.set(key, String(value));
        },
        removeItem(key) {
            data.delete(key);
        }
    };
}

beforeEach(() => {
    globalThis.localStorage = createStorage();
});

describe('Audio - Persistencia compatible con el progreso', () => {
    it('setMusicEnabled conserva casos resueltos y tarjetas', () => {
        globalThis.localStorage.setItem('sql-quest-progress', JSON.stringify({
            solved: [1, 2, 3],
            withHelp: [2],
            currentDifficulty: 'intermedio',
            soundEnabled: true,
            musicEnabled: true
        }));

        setMusicEnabled(false);
        const state = JSON.parse(globalThis.localStorage.getItem('sql-quest-progress'));

        assert.deepEqual(state.solved, [1, 2, 3]);
        assert.deepEqual(state.withHelp, [2]);
        assert.equal(state.currentDifficulty, 'intermedio');
        assert.equal(state.musicEnabled, false);
        assert.equal(state.soundEnabled, true);
    });

    it('setSfxEnabled conserva casos resueltos', () => {
        globalThis.localStorage.setItem('sql-quest-progress', JSON.stringify({
            solved: [4, 5],
            withHelp: [],
            currentDifficulty: 'avanzado',
            soundEnabled: true,
            musicEnabled: false
        }));

        setSfxEnabled(false);
        const state = JSON.parse(globalThis.localStorage.getItem('sql-quest-progress'));

        assert.deepEqual(state.solved, [4, 5]);
        assert.equal(state.currentDifficulty, 'avanzado');
        assert.equal(state.soundEnabled, false);
        assert.equal(state.musicEnabled, false);
    });
});
