/**
 * Verifica que cambiar las preferencias de audio no borre el progreso.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setMusicEnabled, setSfxEnabled, setMusicVolume, setSfxVolume, getAudioPrefs } from '../src/audio.js';
import { loadProgress, saveProgress } from '../src/progress.js';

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

    it('los volúmenes y la vista amplia se guardan en el mismo estado global sin perder progreso', () => {
        globalThis.localStorage.setItem('sql-quest-progress', JSON.stringify({
            solved: [1, 6],
            withHelp: [6],
            currentDifficulty: 'intermedio',
            soundEnabled: true,
            musicEnabled: true
        }));

        setMusicVolume(0.35);
        setSfxVolume(0.9);
        saveProgress({ wideView: true });

        const state = JSON.parse(globalThis.localStorage.getItem('sql-quest-progress'));
        assert.deepEqual(state.solved, [1, 6]);
        assert.deepEqual(state.withHelp, [6]);
        assert.equal(state.currentDifficulty, 'intermedio');
        assert.equal(state.musicVolume, 0.35);
        assert.equal(state.sfxVolume, 0.9);
        assert.equal(state.wideView, true);

        const prefs = getAudioPrefs();
        assert.equal(prefs.musicVolume, 0.35);
        assert.equal(prefs.sfxVolume, 0.9);

        const progress = loadProgress();
        assert.equal(progress.wideView, true);
        assert.equal(progress.musicVolume, 0.35);
        assert.equal(progress.sfxVolume, 0.9);
    });

    it('los volúmenes se limitan al rango 0..1 y hay valores por defecto', () => {
        const defaults = loadProgress();
        assert.equal(defaults.musicVolume, 0.7);
        assert.equal(defaults.sfxVolume, 0.7);
        assert.equal(defaults.wideView, false);

        assert.equal(setMusicVolume(3), 1);
        assert.equal(setSfxVolume(-1), 0);
    });
});
