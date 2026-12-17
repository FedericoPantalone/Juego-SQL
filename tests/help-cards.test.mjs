/**
 * Tests de las tarjetas de ayuda y la carpeta persistente.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels.js';
import {
    STORAGE_KEY,
    splitLesson,
    pickHintExample,
    loadCards,
    saveCard,
    removeCard,
    isCardSaved,
    getCardsByType,
    getCardCounts,
    buildLessonCard,
    buildHintCard,
    buildNoteCard,
    deriveNote,
    clearCards
} from '../src/help-cards.js';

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
        },
        clear() {
            data.clear();
        },
        key(index) {
            return [...data.keys()][index] ?? null;
        },
        get length() {
            return data.size;
        }
    };
}

beforeEach(() => {
    globalThis.localStorage = createStorage();
});

describe('Tarjetas de ayuda - Contenido', () => {
    it('separa explicación y ejemplo de una lección', () => {
        const level = LEVELS[0];
        const { explanation, example } = splitLesson(level.lesson, level.solution);

        assert.ok(explanation.includes('SELECT'));
        assert.equal(example, 'SELECT * FROM gatos;');
        assert.equal(explanation.includes('**Ejemplo:**'), false);
    });

    it('extrae el ejemplo de lecciones avanzadas con consultas largas', () => {
        const level = LEVELS.find(item => item.id === 20);
        const { example } = splitLesson(level.lesson, level.solution);

        assert.ok(example.startsWith('WITH '));
        assert.ok(example.includes('ROW_NUMBER()'));
    });

    it('cada lección de los 20 casos produce una tarjeta con explicación y ejemplo', () => {
        for (const level of LEVELS) {
            const card = buildLessonCard(level);
            assert.equal(card.id, `lesson-${level.id}`);
            assert.equal(card.type, 'lesson');
            assert.ok(card.explanation.length > 20, `Caso ${level.id} sin explicación`);
            assert.ok(card.example.length > 5, `Caso ${level.id} sin ejemplo`);
            assert.match(card.title, new RegExp(`Caso ${level.id}`));
        }
    });

    it('la tarjeta de pista usa el ejemplo SQL de la pista cuando existe', () => {
        const level = LEVELS[0];
        const hint = level.hints[2];
        const example = pickHintExample(hint, level.solution);
        assert.equal(example, 'SELECT * FROM gatos;');
    });

    it('la tarjeta de pista cae en la solución si la pista no trae consulta', () => {
        const level = LEVELS[0];
        const hint = level.hints[0];
        const example = pickHintExample(hint, level.solution);
        assert.equal(example, level.solution);
    });

    it('construye una tarjeta de pista con tipo, índice y explicación', () => {
        const level = LEVELS[1];
        const card = buildHintCard(level, 2, level.hints[1]);

        assert.equal(card.id, `hint-${level.id}-2`);
        assert.equal(card.type, 'hint');
        assert.equal(card.hintIndex, 2);
        assert.equal(card.explanation, level.hints[1]);
        assert.ok(card.example.length > 5);
    });
});

describe('Tarjetas de ayuda - Persistencia', () => {
    it('guarda y carga tarjetas desde localStorage', () => {
        const card = buildLessonCard(LEVELS[0]);
        saveCard(card);

        const raw = JSON.parse(globalThis.localStorage.getItem(STORAGE_KEY));
        assert.equal(raw.length, 1);
        assert.equal(raw[0].id, 'lesson-1');

        const loaded = loadCards();
        assert.equal(loaded.length, 1);
        assert.equal(loaded[0].example, 'SELECT * FROM gatos;');
    });

    it('actualiza una tarjeta existente sin duplicarla', () => {
        const card = buildLessonCard(LEVELS[0]);
        saveCard(card);
        const first = loadCards()[0];

        saveCard({ ...card, explanation: 'Explicación actualizada' });
        const loaded = loadCards();

        assert.equal(loaded.length, 1);
        assert.equal(loaded[0].explanation, 'Explicación actualizada');
        assert.equal(loaded[0].createdAt, first.createdAt);
        assert.equal(isCardSaved('lesson-1'), true);
    });

    it('separa lecciones y pistas y cuenta el total', () => {
        const level = LEVELS[0];
        saveCard(buildLessonCard(level));
        saveCard(buildHintCard(level, 1, level.hints[0]));
        saveCard(buildHintCard(level, 2, level.hints[1]));

        assert.equal(getCardsByType('lesson').length, 1);
        assert.equal(getCardsByType('hint').length, 2);
        assert.deepEqual(getCardCounts(), { lesson: 1, hint: 2, note: 0, total: 3 });
    });

    it('elimina una tarjeta por id', () => {
        const level = LEVELS[0];
        saveCard(buildLessonCard(level));
        saveCard(buildHintCard(level, 1, level.hints[0]));

        const remaining = removeCard('lesson-1');
        assert.equal(remaining.length, 1);
        assert.equal(isCardSaved('lesson-1'), false);
        assert.equal(isCardSaved('hint-1-1'), true);
    });

    it('tolera almacenamiento corrupto o con basura', () => {
        globalThis.localStorage.setItem(STORAGE_KEY, '{no es json');
        assert.deepEqual(loadCards(), []);

        globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify([
            null,
            { id: 'lesson-1' },
            { id: 'x', type: 'otro', levelId: 1 },
            buildLessonCard(LEVELS[0])
        ]));
        const loaded = loadCards();
        assert.equal(loaded.length, 1);
        assert.equal(loaded[0].type, 'lesson');
    });

    it('vacía la carpeta con clearCards', () => {
        saveCard(buildLessonCard(LEVELS[0]));
        clearCards();
        assert.equal(getCardCounts().total, 0);
    });
});

describe('Mis apuntes - Resumen de funciones', () => {
    it('deriva término y resumen breve de un concepto', () => {
        assert.deepEqual(
            deriveNote('WHERE — Filtrar filas con una condición'),
            { term: 'WHERE', summary: 'Filtrar filas con una condición' }
        );
    });

    it('quita las aclaraciones entre paréntesis del resumen', () => {
        assert.deepEqual(
            deriveNote('UNION — Unir resultados de dos consultas (sin duplicados)'),
            { term: 'UNION', summary: 'Unir resultados de dos consultas' }
        );
    });

    it('los 20 casos producen un apunte corto con término y resumen', () => {
        for (const level of LEVELS) {
            const { term, summary } = deriveNote(level.concept);
            assert.ok(term.length > 0, `Caso ${level.id} sin término`);
            assert.ok(summary.length > 0, `Caso ${level.id} sin resumen`);
            assert.ok(summary.length <= 46, `Caso ${level.id} resumen demasiado largo`);
        }
    });

    it('construye el apunte de un caso con id note-{id}', () => {
        const level = LEVELS[3];
        const note = buildNoteCard(level);
        assert.equal(note.id, `note-${level.id}`);
        assert.equal(note.type, 'note');
        assert.equal(note.title, 'WHERE');
        assert.equal(note.explanation, 'Filtrar filas con una condición');
    });

    it('guarda apuntes y los devuelve ordenados por caso', () => {
        saveCard(buildNoteCard(LEVELS[4]));
        saveCard(buildNoteCard(LEVELS[0]));
        saveCard(buildNoteCard(LEVELS[2]));

        const notes = getCardsByType('note');
        assert.deepEqual(notes.map(note => note.levelId), [1, 3, 5]);
        assert.deepEqual(getCardCounts(), { lesson: 0, hint: 0, note: 3, total: 3 });
    });

    it('los apuntes son de solo lectura: removeCard no los elimina', () => {
        saveCard(buildNoteCard(LEVELS[0]));
        saveCard(buildLessonCard(LEVELS[0]));

        removeCard('note-1');
        assert.equal(isCardSaved('note-1'), true);

        removeCard('lesson-1');
        assert.equal(isCardSaved('lesson-1'), false);
    });

    it('persiste los apuntes en localStorage', () => {
        saveCard(buildNoteCard(LEVELS[0]));
        const raw = JSON.parse(globalThis.localStorage.getItem(STORAGE_KEY));
        assert.equal(raw.length, 1);
        assert.equal(raw[0].type, 'note');
        assert.equal(raw[0].id, 'note-1');
    });
});
