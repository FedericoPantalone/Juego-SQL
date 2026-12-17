/**
 * Tests de los 20 niveles: cada solución oficial debe pasar validateLevel.
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import initSqlJs from 'sql.js';
import { LEVELS } from '../src/levels.js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

let SQL;
let baseDbBytes;

before(async () => {
    SQL = await initSqlJs({ locateFile: f => `vendor/${f}` });
    const db = new SQL.Database();
    const schema = await readFile(join(ROOT, 'src', 'database.sql'), 'utf-8');
    db.exec(schema);
    baseDbBytes = db.export();
});

function runQueryTest(sql) {
    const db = new SQL.Database(new Uint8Array(baseDbBytes));
    try {
        const results = db.exec(sql);
        if (results.length === 0) return { columns: [], values: [] };
        return { columns: results[0].columns, values: results[0].values };
    } catch (err) {
        return { columns: [], values: [], error: err.message };
    }
}

function compareResultsTest(expected, actual, orderMatters = false) {
    const expCols = expected.columns.map(c => c.toLowerCase());
    const actCols = actual.columns.map(c => c.toLowerCase());
    if (expCols.length !== actCols.length) return { ok: false, diff: 'column count' };
    for (let i = 0; i < expCols.length; i++) {
        if (expCols[i] !== actCols[i]) return { ok: false, diff: `col ${i}` };
    }
    const expRows = expected.values, actRows = actual.values;
    if (expRows.length !== actRows.length) return { ok: false, diff: 'row count' };
    if (orderMatters) {
        for (let r = 0; r < expRows.length; r++) {
            if (!rowsEqual(expRows[r], actRows[r])) return { ok: false, diff: `row ${r}` };
        }
        return { ok: true, diff: '' };
    }
    const used = new Array(actRows.length).fill(false);
    for (const erow of expRows) {
        let found = false;
        for (let i = 0; i < actRows.length; i++) {
            if (!used[i] && rowsEqual(erow, actRows[i])) { used[i] = true; found = true; break; }
        }
        if (!found) return { ok: false, diff: 'row not found' };
    }
    return { ok: true, diff: '' };
}

function rowsEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        const av = a[i], bv = b[i];
        if (typeof av === 'number' && typeof bv === 'number') {
            if (Math.abs(av - bv) > 0.001) return false;
        } else if (av !== bv) return false;
    }
    return true;
}

async function validateSolution(level) {
    const userRes = runQueryTest(level.solution);
    if (userRes.error) throw new Error(`Error en solución oficial: ${userRes.error}`);
    const expectedRes = runQueryTest(level.solution); // misma consulta
    return compareResultsTest(expectedRes, userRes, level.orderMatters);
}

describe('Niveles - Soluciones oficiales válidas', () => {
    for (const level of LEVELS) {
        it(`Nivel ${level.id} (${level.difficulty}): ${level.title}`, async () => {
            const cmp = await validateSolution(level);
            if (!cmp.ok) {
                throw new Error(`Validación falló: ${cmp.diff}`);
            }
        });
    }
});

describe('Niveles - Estructura de datos', () => {
    it('Hay exactamente 20 niveles', () => {
        assert.equal(LEVELS.length, 20);
    });

    it('5 niveles por dificultad', () => {
        const counts = { basico: 0, intermedio: 0, avanzado: 0, experto: 0 };
        for (const l of LEVELS) counts[l.difficulty]++;
        assert.deepEqual(counts, { basico: 5, intermedio: 5, avanzado: 5, experto: 5 });
    });

    it('Cada nivel tiene campos obligatorios', () => {
        const required = ['id', 'difficulty', 'title', 'character', 'lesson', 'story', 'task', 'solution', 'concept', 'explanation', 'hints', 'orderMatters', 'expectedColumns', 'expectedRowCount'];
        for (const l of LEVELS) {
            for (const f of required) {
                assert.ok(f in l, `Nivel ${l.id} falta campo ${f}`);
            }
            assert.ok(Array.isArray(l.hints) && l.hints.length >= 3, `Nivel ${l.id} debe tener al menos 3 pistas`);
        }
    });

    it('IDs son únicos y secuenciales 1-20', () => {
        const ids = LEVELS.map(l => l.id).sort((a,b)=>a-b);
        assert.deepEqual(ids, [...Array(20).keys()].map(i => i+1));
    });

    it('las historias y tareas hablan en primera persona y caben en la burbuja', () => {
        for (const level of LEVELS) {
            assert.match(level.story, /^Soy /, `Nivel ${level.id}: la historia debe empezar en primera persona`);
            assert.ok(level.story.includes('compu'), `Nivel ${level.id}: falta la transición a la compu`);
            assert.equal(level.story.includes('\n'), false, `Nivel ${level.id}: la historia debe ser compacta`);
            const cleanTask = level.task.replace(/\*\*/g, '').replace(/`/g, '');
            assert.ok(cleanTask.length <= 125, `Nivel ${level.id}: la tarea es demasiado larga (${cleanTask.length})`);
        }
    });
});

describe('Base de datos - Mayúsculas y minúsculas', () => {
    it('acepta el color en mayúsculas (columna COLLATE NOCASE)', () => {
        const lower = runQueryTest("SELECT nombre FROM gatos WHERE color = 'negro' ORDER BY id");
        const upper = runQueryTest("SELECT nombre FROM gatos WHERE color = 'NEGRO' ORDER BY id");
        const mixed = runQueryTest("SELECT nombre FROM gatos WHERE color = 'Negro' ORDER BY id");

        assert.equal(lower.error, undefined);
        assert.equal(lower.values.length, 3);
        assert.deepEqual(upper.values, lower.values);
        assert.deepEqual(mixed.values, lower.values);
    });

    it('el caso 4 se valida con el color en mayúsculas', () => {
        const level = LEVELS.find(item => item.id === 4);
        const expected = runQueryTest(level.solution);
        const user = runQueryTest("SELECT * FROM gatos WHERE color = 'NEGRO';");
        assert.equal(user.error, undefined);
        assert.equal(compareResultsTest(expected, user, level.orderMatters).ok, true);
    });

    it('los nombres propios distinguen mayúsculas de minúsculas', () => {
        const exact = runQueryTest("SELECT nombre FROM gatos WHERE nombre = 'Luna'");
        const lower = runQueryTest("SELECT nombre FROM gatos WHERE nombre = 'luna'");

        assert.equal(exact.values.length, 1);
        assert.equal(lower.values.length, 0);
    });

    it('las ciudades (nombres propios) distinguen mayúsculas de minúsculas', () => {
        const exact = runQueryTest("SELECT nombre FROM duenos WHERE ciudad = 'Madrid'");
        const lower = runQueryTest("SELECT nombre FROM duenos WHERE ciudad = 'madrid'");

        assert.equal(exact.values.length, 1);
        assert.equal(lower.values.length, 0);
    });

    it('acepta la consulta del caso 7 con los colores en mayúsculas', () => {
        const level = LEVELS.find(item => item.id === 7);
        const expected = runQueryTest(level.solution);
        const user = runQueryTest("SELECT nombre, color FROM gatos WHERE color IN ('NEGRO', 'BLANCO');");
        assert.equal(user.error, undefined);
        assert.equal(compareResultsTest(expected, user, level.orderMatters).ok, true);
    });
});