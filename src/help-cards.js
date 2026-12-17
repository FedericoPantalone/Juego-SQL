/**
 * Tarjetas de ayuda del juego y su carpeta persistente.
 *
 * Cada tarjeta guarda una explicación y un ejemplo. Las lecciones se guardan
 * como tarjetas azules, las pistas como tarjetas lilas y los apuntes de
 * funciones resueltas como notas doradas de solo lectura. Todo vive en
 * localStorage: no hay backend ni recursos externos.
 *
 * @module help-cards
 */

const STORAGE_KEY = 'sql-quest-help-cards';
const VALID_TYPES = new Set(['lesson', 'hint', 'note']);
const NOTE_SUMMARY_MAX = 46;

/**
 * @typedef {{
 *   id: string,
 *   type: 'lesson'|'hint'|'note',
 *   levelId: number,
 *   hintIndex?: number,
 *   title: string,
 *   concept: string,
 *   explanation: string,
 *   example: string,
 *   createdAt: string,
 *   updatedAt: string
 * }} HelpCard
 */

/** @returns {Storage|null} */
function getStorage() {
    try {
        return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch {
        return null;
    }
}

/** @param {unknown} value @returns {string} */
function text(value) {
    return value === null || value === undefined ? '' : String(value);
}

/**
 * Limpia espacios y saltos de línea repetidos sin tocar el contenido útil.
 * @param {string} value
 * @returns {string}
 */
function tidy(value) {
    return text(value)
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/**
 * Valida y normaliza una tarjeta antes de guardarla o devolverla.
 * @param {unknown} raw
 * @returns {HelpCard|null}
 */
function normalizeCard(raw) {
    if (!raw || typeof raw !== 'object') return null;

    const card = /** @type {Record<string, unknown>} */ (raw);
    const type = text(card.type);
    const levelId = Number(card.levelId);
    const id = text(card.id).trim();

    if (!VALID_TYPES.has(type)) return null;
    if (!Number.isInteger(levelId) || levelId < 1) return null;
    if (!id) return null;

    const now = new Date().toISOString();
    const createdAt = text(card.createdAt) || now;
    const hintIndex = type === 'hint' ? Number(card.hintIndex) || 1 : undefined;

    return {
        id,
        type,
        levelId,
        ...(hintIndex ? { hintIndex } : {}),
        title: text(card.title).trim() || `Caso ${levelId}`,
        concept: text(card.concept).trim(),
        explanation: tidy(card.explanation),
        example: tidy(card.example),
        createdAt,
        updatedAt: text(card.updatedAt) || createdAt
    };
}

/**
 * Separa una lección en explicación y ejemplo SQL.
 * @param {string} lesson
 * @param {string} [fallbackExample]
 * @returns {{explanation: string, example: string}}
 */
export function splitLesson(lesson, fallbackExample = '') {
    const source = text(lesson);
    const exampleMatch = source.match(/\*\*Ejemplo:\*\*\s*`([^`]+)`/i);
    let explanation = source;
    let example = text(fallbackExample);

    if (exampleMatch) {
        example = exampleMatch[1];
        explanation = source.replace(exampleMatch[0], '');
    }

    return {
        explanation: tidy(explanation),
        example: tidy(example)
    };
}

/**
 * Elige un ejemplo corto para una pista. Si la pista contiene una consulta,
 * se usa esa consulta; si no, se usa la solución del caso como referencia.
 * @param {string} hint
 * @param {string} fallback
 * @returns {string}
 */
export function pickHintExample(hint, fallback = '') {
    const snippets = [...text(hint).matchAll(/`([^`]+)`/g)]
        .map(match => match[1].trim())
        .filter(Boolean);

    const sqlLike = snippets.find(snippet =>
        /^(SELECT|FROM|WHERE|ORDER\s+BY|GROUP\s+BY|JOIN|WITH|HAVING|LIMIT|UNION|CASE|COUNT|SUM|AVG|INSERT|UPDATE|DELETE)\b/i.test(snippet) &&
        snippet.length > 8
    );

    return tidy(sqlLike || fallback);
}

/**
 * Carga todas las tarjetas guardadas. Si el almacenamiento está corrupto,
 * devuelve una carpeta vacía en vez de romper el juego.
 * @returns {HelpCard[]}
 */
export function loadCards() {
    const storage = getStorage();
    if (!storage) return [];

    try {
        const raw = storage.getItem(STORAGE_KEY);
        if (!raw) return [];

        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        /** @type {Map<string, HelpCard>} */
        const unique = new Map();
        for (const rawCard of parsed) {
            const card = normalizeCard(rawCard);
            if (card) unique.set(card.id, card);
        }
        return [...unique.values()];
    } catch {
        return [];
    }
}

/**
 * Guarda o actualiza una tarjeta. Devuelve la carpeta completa.
 * @param {HelpCard|Record<string, unknown>} card
 * @returns {HelpCard[]}
 */
export function saveCard(card) {
    const normalized = normalizeCard(card);
    if (!normalized) return loadCards();

    const storage = getStorage();
    if (!storage) return [normalized];

    const cards = loadCards();
    const index = cards.findIndex(existing => existing.id === normalized.id);

    if (index >= 0) {
        normalized.createdAt = cards[index].createdAt;
        normalized.updatedAt = new Date().toISOString();
        cards[index] = normalized;
    } else {
        cards.push(normalized);
    }

    try {
        storage.setItem(STORAGE_KEY, JSON.stringify(cards));
    } catch {
        // Sin espacio o almacenamiento bloqueado: el juego sigue funcionando.
    }

    return cards;
}

/**
 * Elimina una tarjeta por id. Los apuntes ("Mis apuntes") son de solo
 * lectura: se conservan aunque se pida borrarlos.
 * @param {string} id
 * @returns {HelpCard[]}
 */
export function removeCard(id) {
    const target = text(id);
    const cards = loadCards().filter(card => !(card.id === target && card.type !== 'note'));
    const storage = getStorage();
    if (storage) {
        try {
            storage.setItem(STORAGE_KEY, JSON.stringify(cards));
        } catch {
            // Ignorar almacenamiento bloqueado.
        }
    }
    return cards;
}

/**
 * Comprueba si una tarjeta ya está guardada.
 * @param {string} id
 * @returns {boolean}
 */
export function isCardSaved(id) {
    return loadCards().some(card => card.id === text(id));
}

/**
 * Deriva un resumen muy breve de la función a partir del concepto del caso.
 * Ejemplo: "WHERE — Filtrar filas con una condición" ->
 * { term: "WHERE", summary: "Filtrar filas con una condición" }.
 * @param {string} concept
 * @returns {{term: string, summary: string}}
 */
export function deriveNote(concept) {
    const source = text(concept).replace(/\s+/g, ' ').trim();
    const separator = source.match(/\s+[—–]\s+|\s+-\s+/);

    let term = source;
    let summary = '';

    if (separator && separator.index !== undefined) {
        term = source.slice(0, separator.index).trim();
        summary = source.slice(separator.index + separator[0].length).trim();
    }

    // Quita aclaraciones entre paréntesis y compacta espacios.
    summary = summary
        .replace(/\s*\([^)]*\)\s*/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (summary.length > NOTE_SUMMARY_MAX) {
        const cut = summary.slice(0, NOTE_SUMMARY_MAX);
        const lastSpace = cut.lastIndexOf(' ');
        const base = lastSpace > NOTE_SUMMARY_MAX / 2 ? cut.slice(0, lastSpace) : cut;
        summary = `${base.replace(/[\s.,;:]+$/, '')}…`;
    }

    return { term: term || source, summary };
}

/**
 * Devuelve las entradas de un tipo. Lecciones y pistas van de la más reciente
 * a la más antigua; los apuntes siguen el orden de los casos.
 * @param {'lesson'|'hint'|'note'} type
 * @returns {HelpCard[]}
 */
export function getCardsByType(type) {
    const cards = loadCards().filter(card => card.type === type);
    if (type === 'note') {
        return cards.sort((a, b) => a.levelId - b.levelId);
    }
    return cards.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Cuenta las tarjetas y apuntes de la carpeta.
 * @returns {{lesson: number, hint: number, note: number, total: number}}
 */
export function getCardCounts() {
    const cards = loadCards();
    return {
        lesson: cards.filter(card => card.type === 'lesson').length,
        hint: cards.filter(card => card.type === 'hint').length,
        note: cards.filter(card => card.type === 'note').length,
        total: cards.length
    };
}

/**
 * Construye la tarjeta de lección de un caso.
 * @param {import('./levels.js').Level} level
 * @returns {HelpCard}
 */
export function buildLessonCard(level) {
    const { explanation, example } = splitLesson(level.lesson, level.solution);
    const now = new Date().toISOString();

    return {
        id: `lesson-${level.id}`,
        type: 'lesson',
        levelId: level.id,
        title: `Caso ${level.id} · ${level.concept}`,
        concept: level.concept,
        explanation,
        example,
        createdAt: now,
        updatedAt: now
    };
}

/**
 * Construye la tarjeta de pista de un caso.
 * @param {import('./levels.js').Level} level
 * @param {number} hintIndex - Índice 1-based de la pista
 * @param {string} hint
 * @returns {HelpCard}
 */
export function buildHintCard(level, hintIndex, hint) {
    const now = new Date().toISOString();
    return {
        id: `hint-${level.id}-${hintIndex}`,
        type: 'hint',
        levelId: level.id,
        hintIndex,
        title: `Pista ${hintIndex} · Caso ${level.id}`,
        concept: level.concept,
        explanation: hint,
        example: pickHintExample(hint, level.solution),
        createdAt: now,
        updatedAt: now
    };
}

/**
 * Construye el apunte de un caso resuelto a partir de su concepto.
 * @param {import('./levels.js').Level} level
 * @returns {HelpCard}
 */
export function buildNoteCard(level) {
    const { term, summary } = deriveNote(level.concept);
    const now = new Date().toISOString();

    return {
        id: `note-${level.id}`,
        type: 'note',
        levelId: level.id,
        title: term,
        concept: level.concept,
        explanation: summary,
        example: '',
        createdAt: now,
        updatedAt: now
    };
}

/**
 * Vacía la carpeta (útil para tests y para reiniciar el juego).
 * @returns {HelpCard[]}
 */
export function clearCards() {
    const storage = getStorage();
    if (storage) {
        try {
            storage.removeItem(STORAGE_KEY);
        } catch {
            // Ignorar almacenamiento bloqueado.
        }
    }
    return [];
}

export { STORAGE_KEY };
