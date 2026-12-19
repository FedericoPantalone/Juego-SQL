/**
 * Gestión de progreso del jugador en localStorage.
 * Sin backend, todo en el navegador.
 * @module progress
 */

const STORAGE_KEY = 'sql-quest-progress';

/** @typedef {{
 *  solved: number[],           // IDs de casos resueltos
 *  withHelp: number[],         // IDs resueltos con pistas/solución
 *  currentDifficulty: string,  // 'basico'|'intermedio'|'avanzado'|'experto'
 *  soundEnabled: boolean,
 *  musicEnabled: boolean,
 *  musicVolume: number,        // 0..1
 *  sfxVolume: number,          // 0..1
 *  wideView: boolean
 * }} ProgressState */

/** @type {ProgressState} */
const defaultState = {
    solved: [],
    withHelp: [],
    currentDifficulty: 'basico',
    soundEnabled: true,
    musicEnabled: true,
    musicVolume: 0.7,
    sfxVolume: 0.7,
    wideView: false
};

/**
 * Carga el progreso desde localStorage.
 * @returns {ProgressState}
 */
export function loadProgress() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { ...defaultState };
        const parsed = JSON.parse(raw);
        // Migración suave si faltan campos
        return { ...defaultState, ...parsed };
    } catch {
        return { ...defaultState };
    }
}

/**
 * Guarda el progreso en localStorage.
 * @param {Partial<ProgressState>} updates
 * @returns {ProgressState} Estado actualizado
 */
export function saveProgress(updates) {
    const current = loadProgress();
    const next = { ...current, ...updates };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
}

/**
 * Marca un nivel como resuelto.
 * @param {number} levelId
 * @param {boolean} usedHelp - Si usó pistas o vio la solución
 * @returns {ProgressState}
 */
export function markSolved(levelId, usedHelp = false) {
    const state = loadProgress();
    if (!state.solved.includes(levelId)) {
        state.solved.push(levelId);
    }
    if (usedHelp && !state.withHelp.includes(levelId)) {
        state.withHelp.push(levelId);
    }
    return saveProgress(state);
}

/**
 * Comprueba si un nivel está resuelto.
 * @param {number} levelId
 * @returns {boolean}
 */
export function isSolved(levelId) {
    return loadProgress().solved.includes(levelId);
}

/**
 * Comprueba si un nivel se resolvió con ayuda.
 * @param {number} levelId
 * @returns {boolean}
 */
export function wasSolvedWithHelp(levelId) {
    return loadProgress().withHelp.includes(levelId);
}

/**
 * Obtiene el siguiente nivel no resuelto de una dificultad.
 * @param {import('./levels.js').Level[]} levels
 * @returns {import('./levels.js').Level|null}
 */
export function getNextUnsolved(levels) {
    const state = loadProgress();
    for (const lvl of levels) {
        if (!state.solved.includes(lvl.id)) return lvl;
    }
    return null; // Todos resueltos
}

/**
 * Obtiene conteo de resueltos/totales por dificultad.
 * @param {import('./levels.js').Level[]} allLevels
 * @returns {Record<string, {solved: number, total: number}>}
 */
export function getDifficultyStats(allLevels) {
    const state = loadProgress();
    const stats = {};
    for (const lvl of allLevels) {
        if (!stats[lvl.difficulty]) stats[lvl.difficulty] = { solved: 0, total: 0 };
        stats[lvl.difficulty].total++;
        if (state.solved.includes(lvl.id)) stats[lvl.difficulty].solved++;
    }
    return stats;
}

/**
 * Resetea todo el progreso (para testing o nuevo juego).
 * @returns {ProgressState}
 */
export function resetProgress() {
    localStorage.removeItem(STORAGE_KEY);
    return { ...defaultState };
}

/**
 * Actualiza preferencias de sonido/música.
 * @param {{soundEnabled?: boolean, musicEnabled?: boolean}} prefs
 * @returns {ProgressState}
 */
export function setAudioPrefs(prefs) {
    return saveProgress(prefs);
}