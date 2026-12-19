/**
 * Motor de audio sintetizado con Web Audio API.
 * Sin archivos de audio externos: todo generado por código.
 * Melodía compuesta (8 compases, pentatónica) + efectos.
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

/** @type {DelayNode|null} */
let musicDelay = null;

/** @type {number} */
let musicTimeoutId = 0;

/** @type {boolean} */
let initialized = false;

/** @type {boolean} */
let userInteracted = false;

// ============================================
// CONFIGURACIÓN MUSICAL - MELODÍA COMPUESTA
// ============================================

const TEMPO = 64; // BPM - más tranquilo
const BEAT_MS = 60000 / TEMPO; // ~937ms por beat
const BAR_BEATS = 4;
const BAR_MS = BEAT_MS * BAR_BEATS;

// Escala pentatónica mayor (Do) en Hz - octavas 3-5
const PENTATONIC = [
    130.81, 146.83, 164.81, 196.00, 220.00, // Octava 3
    261.63, 293.66, 329.63, 392.00, 440.00, // Octava 4
    523.25, 587.33, 659.25, 783.99, 880.00  // Octava 5
];

// Progresión de acordes: I - vi - IV - V (índices en PENTATONIC)
const CHORD_PROGRESSION = [
    [0, 2, 4],      // Do mayor (Do-Mi-Sol)
    [4, 7, 9],      // La menor (La-Do-Mi)
    [5, 7, 9],      // Fa mayor (Fa-La-Do)
    [7, 9, 11]      // Sol mayor (Sol-Si-Re)
];

// ============================================
// MELODÍA ESCRITA - 8 compases
// Cada nota: { degree: índice en PENTATONIC, duration: 'whole'|'half'|'quarter'|'eighth', rest: boolean }
// degree -1 = silencio (rest)
// durations en beats: whole=4, half=2, quarter=1, eighth=0.5
// ============================================

const MELODY = [
    // Compás 1: Do - Mi - Sol - Mi (ascendente suave)
    { degree: 0, duration: 'quarter' },  // Do
    { degree: 2, duration: 'quarter' },  // Mi
    { degree: 4, duration: 'quarter' },  // Sol
    { degree: 2, duration: 'quarter' },  // Mi

    // Compás 2: Do - Re - Mi - silencio
    { degree: 0, duration: 'quarter' },  // Do
    { degree: 1, duration: 'quarter' },  // Re
    { degree: 2, duration: 'quarter' },  // Mi
    { degree: -1, duration: 'quarter' }, // silencio

    // Compás 3: La - Sol - Fa - Mi (descendente)
    { degree: 7, duration: 'quarter' },  // La (octava 4)
    { degree: 6, duration: 'quarter' },  // Sol
    { degree: 5, duration: 'quarter' },  // Fa
    { degree: 4, duration: 'quarter' },  // Mi

    // Compás 4: Do - silencio - Mi - silencio
    { degree: 0, duration: 'half' },     // Do (2 beats)
    { degree: -1, duration: 'quarter' }, // silencio
    { degree: 2, duration: 'quarter' },  // Mi

    // Compás 5: Fa - Mi - Re - Do (descendente)
    { degree: 5, duration: 'quarter' },  // Fa
    { degree: 4, duration: 'quarter' },  // Mi
    { degree: 3, duration: 'quarter' },  // Re
    { degree: 0, duration: 'quarter' },  // Do

    // Compás 6: Sol - La - Sol - Fa
    { degree: 6, duration: 'quarter' },  // Sol
    { degree: 7, duration: 'quarter' },  // La
    { degree: 6, duration: 'quarter' },  // Sol
    { degree: 5, duration: 'quarter' },  // Fa

    // Compás 7: Mi - Re - Do - silencio
    { degree: 4, duration: 'quarter' },  // Mi
    { degree: 3, duration: 'quarter' },  // Re
    { degree: 0, duration: 'half' },     // Do (2 beats)

    // Compás 8: Do grave - silencio - Do agudo - silencio (cierre)
    { degree: 0, duration: 'quarter' },  // Do (octava 3)
    { degree: -1, duration: 'quarter' }, // silencio
    { degree: 10, duration: 'quarter' }, // Do (octava 5)
    { degree: -1, duration: 'quarter' }, // silencio
];

// Variante B para el segundo loop - ligeramente diferente
const MELODY_VARIANT_B = [
    { degree: 0, duration: 'quarter' },  { degree: 2, duration: 'quarter' },
    { degree: 4, duration: 'eighth' },   { degree: 2, duration: 'eighth' }, { degree: 0, duration: 'quarter' },
    { degree: 1, duration: 'quarter' },  { degree: 2, duration: 'quarter' }, { degree: 4, duration: 'half' },
    { degree: 7, duration: 'quarter' },  { degree: 6, duration: 'quarter' }, { degree: 5, duration: 'quarter' }, { degree: 4, duration: 'quarter' },
    { degree: 0, duration: 'half' },     { degree: -1, duration: 'quarter' }, { degree: 4, duration: 'quarter' },
    { degree: 5, duration: 'quarter' },  { degree: 4, duration: 'quarter' }, { degree: 3, duration: 'quarter' }, { degree: 0, duration: 'quarter' },
    { degree: 6, duration: 'quarter' },  { degree: 7, duration: 'quarter' }, { degree: 9, duration: 'quarter' }, { degree: 7, duration: 'quarter' },
    { degree: 4, duration: 'quarter' },  { degree: 3, duration: 'quarter' }, { degree: 0, duration: 'half' },
    { degree: 10, duration: 'quarter' }, { degree: -1, duration: 'quarter' }, { degree: 0, duration: 'quarter' }, { degree: -1, duration: 'quarter' },
];

let currentMelody = MELODY;
let melodyIndex = 0;
let barCount = 0;
let chordIndex = 0;
let useVariant = false;

// ============================================
// INICIALIZACIÓN
// ============================================

// ============================================
// VOLÚMENES BASE
// ============================================

const MUSIC_BASE_GAIN = 0.6;
const SFX_BASE_GAIN = 0.25;
const DEFAULT_VOLUME = 0.7;

function clampVolume(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return DEFAULT_VOLUME;
    return Math.min(1, Math.max(0, number));
}

/**
 * Inicializa el AudioContext (requiere interacción del usuario).
 * @returns {Promise<void>}
 */
export async function initAudio() {
    if (initialized) return;

    const prefs = loadAudioPrefs();

    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.10; // Volumen master más bajo
    masterGain.connect(audioCtx.destination);

    musicGain = audioCtx.createGain();
    musicGain.gain.value = MUSIC_BASE_GAIN * prefs.musicVolume;
    musicGain.connect(masterGain);

    // Eco muy sutil para la música
    musicDelay = audioCtx.createDelay();
    musicDelay.delayTime.value = 0.25; // 250ms
    const delayFeedback = audioCtx.createGain();
    delayFeedback.gain.value = 0.15;
    musicDelay.connect(delayFeedback);
    delayFeedback.connect(musicDelay);
    musicDelay.connect(masterGain);

    sfxGain = audioCtx.createGain();
    sfxGain.gain.value = SFX_BASE_GAIN * prefs.sfxVolume;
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
 * Carga preferencias de audio desde localStorage.
 * @returns {{soundEnabled: boolean, musicEnabled: boolean, musicVolume: number, sfxVolume: number}}
 */
function loadAudioPrefs() {
    try {
        const raw = localStorage.getItem('sql-quest-progress');
        if (raw) {
            const p = JSON.parse(raw);
            return {
                soundEnabled: p.soundEnabled ?? true,
                musicEnabled: p.musicEnabled ?? true,
                musicVolume: clampVolume(p.musicVolume ?? DEFAULT_VOLUME),
                sfxVolume: clampVolume(p.sfxVolume ?? DEFAULT_VOLUME)
            };
        }
    } catch {}
    return {
        soundEnabled: true,
        musicEnabled: true,
        musicVolume: DEFAULT_VOLUME,
        sfxVolume: DEFAULT_VOLUME
    };
}

/**
 * Activa/desactiva música.
 * @param {boolean} enabled
 */
export function setMusicEnabled(enabled) {
    writeAudioPrefs({ musicEnabled: enabled });
    if (enabled) startMusic(); else stopMusic();
}

/**
 * Guarda solo las preferencias de audio sin borrar el resto del progreso.
 * @param {{soundEnabled?: boolean, musicEnabled?: boolean}} prefs
 */
function writeAudioPrefs(prefs) {
    try {
        const raw = localStorage.getItem('sql-quest-progress');
        const current = raw ? JSON.parse(raw) : {};
        localStorage.setItem('sql-quest-progress', JSON.stringify({ ...current, ...prefs }));
    } catch {
        // Si localStorage no está disponible, el audio sigue funcionando en memoria.
    }
}

/**
 * Activa/desactiva efectos.
 * @param {boolean} enabled
 */
export function setSfxEnabled(enabled) {
    writeAudioPrefs({ soundEnabled: enabled });
}

/**
 * Ajusta el volumen de la música (0..1) y lo guarda en las preferencias globales.
 * @param {number} volume
 * @returns {number} Volumen aplicado
 */
export function setMusicVolume(volume) {
    const applied = clampVolume(volume);
    writeAudioPrefs({ musicVolume: applied });
    if (musicGain) musicGain.gain.value = MUSIC_BASE_GAIN * applied;
    return applied;
}

/**
 * Ajusta el volumen de los efectos (0..1) y lo guarda en las preferencias globales.
 * @param {number} volume
 * @returns {number} Volumen aplicado
 */
export function setSfxVolume(volume) {
    const applied = clampVolume(volume);
    writeAudioPrefs({ sfxVolume: applied });
    if (sfxGain) sfxGain.gain.value = SFX_BASE_GAIN * applied;
    return applied;
}

/**
 * Devuelve estado actual de preferencias.
 * @returns {{soundEnabled: boolean, musicEnabled: boolean, musicVolume: number, sfxVolume: number}}
 */
export function getAudioPrefs() {
    return loadAudioPrefs();
}

// ============================================
// MÚSICA - LOOP BASADO EN MELODÍA ESCRITA
// ============================================

/**
 * Inicia el loop de música.
 */
function startMusic() {
    if (!musicGain || musicTimeoutId) return;
    stopMusic();
    melodyIndex = 0;
    barCount = 0;
    chordIndex = 0;
    useVariant = false;
    currentMelody = MELODY;
    scheduleNextNote();
}

/**
 * Detiene la música.
 */
function stopMusic() {
    if (musicTimeoutId) {
        clearTimeout(musicTimeoutId);
        musicTimeoutId = 0;
    }
}

/**
 * Programa la siguiente nota de la melodía.
 */
function scheduleNextNote() {
    if (!musicGain) return;

    const note = currentMelody[melodyIndex];
    if (!note) {
        // Fin de la melodía - repetir con variante
        melodyIndex = 0;
        barCount++;
        if (barCount % 2 === 0) {
            useVariant = !useVariant;
            currentMelody = useVariant ? MELODY_VARIANT_B : MELODY;
        }
        // Avanzar acorde cada 4 compases (16 beats)
        if (barCount % 4 === 0) {
            chordIndex = (chordIndex + 1) % CHORD_PROGRESSION.length;
        }
        scheduleNextNote();
        return;
    }

    const now = audioCtx.currentTime;
    const when = now + 0.02;

    // Calcular duración en ms
    const durationMap = { 'whole': BAR_MS, 'half': BAR_MS / 2, 'quarter': BAR_MS / 4, 'eighth': BAR_MS / 8 };
    const noteDurationMs = durationMap[note.duration] || BAR_MS / 4;
    const noteDurationSec = noteDurationMs / 1000;

    if (note.degree >= 0) {
        // Nota melódica
        const freq = PENTATONIC[note.degree];
        playTone(freq, when, noteDurationMs * 0.85, 'sine', musicGain, 0.08);

        // Eco sutil para notas principales
        if (musicDelay) {
            playTone(freq, when + 0.25, noteDurationMs * 0.6, 'sine', musicDelay, 0.03);
        }
    }
    // Si degree === -1 es silencio, no tocamos nada

    // Avanzar a la siguiente nota
    melodyIndex++;

    // Calcular cuándo tocar la siguiente
    const nextDelay = noteDurationMs;

    musicTimeoutId = setTimeout(scheduleNextNote, nextDelay);
}

// ============================================
// BAJO Y PAD (acordes) - más sutiles
// ============================================

function playChordPad(chordIdx, when, durationMs) {
    const chord = CHORD_PROGRESSION[chordIdx];
    const durationSec = durationMs / 1000;

    // Bajo: fundamental una octava abajo
    const rootFreq = PENTATONIC[chord[0]] * 0.5;
    playTone(rootFreq, when, durationMs, 'triangle', musicGain, 0.04);

    // Pad: notas del acorde con ataque muy lento
    for (const noteIdx of chord) {
        const freq = PENTATONIC[noteIdx];
        const delay = Math.random() * 0.15;
        playTone(freq, when + delay, durationMs * 1.5, 'sine', musicGain, 0.02);
    }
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
    const attack = Math.min(0.4, dur * 0.3);
    const release = Math.min(0.6, dur * 0.4);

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
    playSfx(720, 0.05, 'sine', 0.015);
}

/** Reproduce sonido de acierto (arpejo ascendente suave). */
export function playSuccess() {
    const notes = [440, 554.37, 659.25, 880]; // La - Do# - Mi - La
    notes.forEach((freq, i) => {
        setTimeout(() => playSfx(freq, 0.12, 'sine', 0.07), i * 70);
    });
}

/** Reproduce sonido de error (bloop grave amable). */
export function playError() {
    playSfx(160, 0.25, 'sine', 0.05);
}

/** Reproduce sonido de pista revelada. */
export function playHint() {
    playSfx(523.25, 0.08, 'triangle', 0.04);
}

/** Reproduce sonido de nivel desbloqueado. */
export function playUnlock() {
    const notes = [440, 523.25, 659.25, 880];
    notes.forEach((freq, i) => {
        setTimeout(() => playSfx(freq, 0.08, 'sine', 0.05), i * 50);
    });
}

/** Reproduce sonido de entrada de cliente. */
export function playClientEnter() {
    playSfx(587.33, 0.08, 'sine', 0.04);
    setTimeout(() => playSfx(659.25, 0.08, 'sine', 0.04), 50);
}

/** Reproduce sonido de salida de cliente. */
export function playClientExit() {
    playSfx(493.88, 0.12, 'sine', 0.04);
    setTimeout(() => playSfx(440, 0.12, 'sine', 0.04), 80);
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
        masterGain = musicGain = sfxGain = musicDelay = null;
        initialized = false;
    }
}