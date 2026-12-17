/**
 * Motor de audio sintetizado con Web Audio API.
 * Sin archivos de audio externos: todo generado por código.
 * Música ambient 8-bit suave (~70 BPM, pentatónica) + efectos.
 * @module audio
 */

/** @type {AudioContext|null} */
let audioCtx = null;

/** @type {GainNode|null} */
let masterGain = null;

/** @type {GainNode|null} */
let musicGain = null;

/** @type {GainNode|null} */
let sfxGain = null;

/** @type {number} */
let musicIntervalId = 0;

/** @type {boolean} */
let initialized = false;

/** @type {boolean} */
let userInteracted = false;

// ============================================
// CONFIGURACIÓN MUSICAL
// ============================================

const TEMPO = 70; // BPM
const BEAT_MS = 60000 / TEMPO; // ~857ms por beat
const BAR_BEATS = 4;
const BAR_MS = BEAT_MS * BAR_BEATS;

// Escala pentatónica mayor (Do) en Hz - octavas 3-5
const PENTATONIC = [
    130.81, 146.83, 164.81, 196.00, 220.00, // Octava 3
    261.63, 293.66, 329.63, 392.00, 440.00, // Octava 4
    523.25, 587.33, 659.25, 783.99, 880.00  // Octava 5
];

// Progresión de acordes (índices en PENTATONIC): I - vi - IV - V
const CHORD_PROGRESSION = [
    [0, 2, 4],      // Do mayor (Do-Mi-Sol)
    [4, 7, 9],      // La menor (La-Do-Mi)
    [5, 7, 9],      // Fa mayor (Fa-La-Do)
    [7, 9, 11]      // Sol mayor (Sol-Si-Re)
];

let chordIndex = 0;
let barCount = 0;
let melodyPhase = 0;

// ============================================
// INICIALIZACIÓN
// ============================================

/**
 * Inicializa el AudioContext (requiere interacción del usuario).
 * @returns {Promise<void>}
 */
export async function initAudio() {
    if (initialized) return;

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.15; // Volumen master bajo
    masterGain.connect(audioCtx.destination);

    musicGain = audioCtx.createGain();
    musicGain.gain.value = 1.0;
    musicGain.connect(masterGain);

    sfxGain = audioCtx.createGain();
    sfxGain.gain.value = 0.3;
    sfxGain.connect(masterGain);

    initialized = true;
}

/**
 * Marca que el usuario interactuó (primer clic) y arranca la música.
 */
export function onUserInteraction() {
    if (userInteracted) return;
    userInteracted = true;
    initAudio().then(() => {
        const state = loadAudioPrefs();
        if (state.musicEnabled) startMusic();
    });
}

/**
 * Carga preferencias de audio desde localStorage (comparte clave con progress).
 * @returns {{soundEnabled: boolean, musicEnabled: boolean}}
 */
function loadAudioPrefs() {
    try {
        const raw = localStorage.getItem('sql-quest-progress');
        if (raw) {
            const p = JSON.parse(raw);
            return {
                soundEnabled: p.soundEnabled ?? true,
                musicEnabled: p.musicEnabled ?? true
            };
        }
    } catch {}
    return { soundEnabled: true, musicEnabled: true };
}

/**
 * Activa/desactiva música.
 * @param {boolean} enabled
 */
export function setMusicEnabled(enabled) {
    const prefs = loadAudioPrefs();
    prefs.musicEnabled = enabled;
    localStorage.setItem('sql-quest-progress', JSON.stringify(prefs));
    if (enabled) startMusic(); else stopMusic();
}

/**
 * Activa/desactiva efectos.
 * @param {boolean} enabled
 */
export function setSfxEnabled(enabled) {
    const prefs = loadAudioPrefs();
    prefs.soundEnabled = enabled;
    localStorage.setItem('sql-quest-progress', JSON.stringify(prefs));
}

/**
 * Devuelve estado actual de preferencias.
 * @returns {{soundEnabled: boolean, musicEnabled: boolean}}
 */
export function getAudioPrefs() {
    return loadAudioPrefs();
}

// ============================================
// MÚSICA GENERATIVA
// ============================================

/**
 * Inicia el loop de música ambient.
 */
function startMusic() {
    if (!musicGain || musicIntervalId) return;
    stopMusic(); // Por si acaso
    chordIndex = 0;
    barCount = 0;
    melodyPhase = 0;
    scheduleNextBar();
}

/**
 * Detiene la música.
 */
function stopMusic() {
    if (musicIntervalId) {
        clearTimeout(musicIntervalId);
        musicIntervalId = 0;
    }
}

/**
 * Programa el siguiente compás.
 */
function scheduleNextBar() {
    if (!musicGain) return;

    const now = audioCtx.currentTime;
    const barStart = now + 0.05; // Pequeño offset

    // --- BAJO: nota fundamental del acorde, cada beat ---
    const chord = CHORD_PROGRESSION[chordIndex];
    const rootFreq = PENTATONIC[chord[0] - (chord[0] > 9 ? 5 : 0)]; // Octava 3
    playTone(rootFreq * 0.5, barStart, BAR_MS * 0.9, 'triangle', musicGain, 0.08);

    // --- ACORDE: pad suave, ataque lento ---
    for (const noteIdx of chord) {
        const freq = PENTATONIC[noteIdx];
        const delay = Math.random() * 0.1; // Ligero desfasaje
        playTone(freq, barStart + delay, BAR_MS * 1.5, 'sine', musicGain, 0.04);
    }

    // --- MELODÍA: una nota por compás, varía ---
    const melodyNote = pickMelodyNote(chord);
    const melodyTime = barStart + BEAT_MS * 0.5 / 1000;
    playTone(melodyNote, melodyTime, BEAT_MS * 2.5 / 1000, 'triangle', musicGain, 0.06);

    // Arpegio sutil en beat 3
    if (barCount % 2 === 0) {
        const arpNote = PENTATONIC[chord[2]];
        playTone(arpNote, barStart + BEAT_MS * 2.5 / 1000, BEAT_MS * 0.8 / 1000, 'sine', musicGain, 0.03);
    }

    // Avanzar progresión
    barCount++;
    if (barCount % 4 === 0) {
        chordIndex = (chordIndex + 1) % CHORD_PROGRESSION.length;
    }

    // Programar siguiente compás
    musicIntervalId = setTimeout(scheduleNextBar, BAR_MS);
}

/**
 * Elige nota melódica para el compás actual (variación controlada).
 * @param {number[]} chord
 * @returns {number} Frecuencia en Hz
 */
function pickMelodyNote(chord) {
    // Notas candidatas: notas del acorde + vecinas pentatónicas
    const candidates = [
        ...chord,
        ...chord.map(n => n + 1).filter(n => n < PENTATONIC.length),
        ...chord.map(n => n - 1).filter(n => n >= 0)
    ];
    // Elegir basado en fase para que suene "compuesto"
    const idx = (melodyPhase + barCount) % candidates.length;
    melodyPhase = (melodyPhase + 1) % 3;
    return PENTATONIC[candidates[idx]];
}

/**
 * Reproduce un tono con envolvente ADSR simple.
 * @param {number} freq - Frecuencia en Hz
 * @param {number} when - Tiempo (audioCtx.currentTime)
 * @param {number} durationMs - Duración en ms
 * @param {'sine'|'triangle'|'square'|'sawtooth'} type
 * @param {AudioNode} destination
 * @param {number} gain - Volumen relativo
 */
function playTone(freq, when, durationMs, type, destination, gain) {
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(env);

    env.connect(destination);

    const dur = durationMs / 1000;
    const attack = Math.min(0.3, dur * 0.3);
    const release = Math.min(0.5, dur * 0.4);

    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(gain, when + attack);
    env.gain.exponentialRampToValueAtTime(0.001, when + dur - release);

    osc.start(when);
    osc.stop(when + dur);
}

// ============================================
// EFECTOS DE SONIDO (SFX)
// ============================================

/** Reproduce un "blip" de clic. */
export function playClick() {
    playSfx(880, 0.04, 'square', 0.02);
}

/** Reproduce sonido de acierto (arpejo ascendente suave). */
export function playSuccess() {
    const notes = [523.25, 659.25, 783.99]; // Do5, Mi5, Sol5
    notes.forEach((freq, i) => {
        setTimeout(() => playSfx(freq, 0.15, 'sine', 0.1), i * 100);
    });
}

/** Reproduce sonido de error (bloop grave amable). */
export function playError() {
    playSfx(180, 0.3, 'sine', 0.1);
}

/** Reproduce sonido de pista revelada. */
export function playHint() {
    playSfx(660, 0.08, 'triangle', 0.05);
}

/** Reproduce sonido de nivel desbloqueado. */
export function playUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, i) => {
        setTimeout(() => playSfx(freq, 0.1, 'triangle', 0.08), i * 60);
    });
}

/**
 * Reproduce un efecto simple.
 * @param {number} freq
 * @param {number} durMs
 * @param {'sine'|'triangle'|'square'|'sawtooth'} type
 * @param {number} gain
 */
function playSfx(freq, durMs, type, gain) {
    if (!audioCtx || !sfxGain) return;
    const prefs = loadAudioPrefs();
    if (!prefs.soundEnabled) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(env);
    env.connect(sfxGain);

    const dur = durMs / 1000;
    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.start(now);
    osc.stop(now + dur);
}

/**
 * Limpia recursos (para tests o cierre).
 */
export function cleanupAudio() {
    stopMusic();
    if (audioCtx) {
        audioCtx.close();
        audioCtx = null;
        masterGain = musicGain = sfxGain = null;
        initialized = false;
    }
}