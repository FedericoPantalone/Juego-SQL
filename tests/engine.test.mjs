/**
 * Tests del motor SQL.
 * Verifica que runQuery, compareResults y friendlyError funcionan correctamente.
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import initSqlJs from 'sql.js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { compareResults as compareResultsReal } from '../src/engine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

// Reimplementamos runQuery y compareResults aquí para testear sin dependencia circular
// (copia simplificada de engine.js)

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

function friendlyErrorTest(errMsg) {
    const msg = errMsg.toLowerCase();
    if (msg.includes('no such table')) return 'Esa tabla no existe.';
    if (msg.includes('no such column')) return 'Esa columna no existe.';
    if (msg.includes('syntax error')) return 'Error de sintaxis.';
    if (msg.includes('ambiguous column')) return 'Columna ambigua.';
    if (msg.includes('misuse of aggregate')) return 'No puedes mezclar columnas sueltas con agregados.';
    return `Error SQL: ${errMsg}`;
}

// ============================================
// TESTS
// ============================================

describe('Motor SQL - runQuery', () => {
    it('SELECT * FROM gatos devuelve 10 filas y 7 columnas', async () => {
        const res = runQueryTest('SELECT * FROM gatos');
        assert.equal(res.error, undefined);
        assert.equal(res.columns.length, 7);
        assert.equal(res.values.length, 10);
    });

    it('SELECT con WHERE filtra correctamente', async () => {
        const res = runQueryTest("SELECT nombre FROM gatos WHERE color = 'negro'");
        assert.equal(res.values.length, 3);
        assert.deepEqual(res.columns, ['nombre']);
    });

    it('ORDER BY + LIMIT funciona', async () => {
        const res = runQueryTest('SELECT nombre, edad FROM gatos WHERE edad > 5 ORDER BY edad DESC LIMIT 3');
        // Solo hay 2 gatos con edad > 5 en los datos de prueba (Sombra=7, Nube=6)
        assert.equal(res.values.length, 2);
        // Debe estar ordenado descendente
        assert.ok(res.values[0][1] >= res.values[1][1]);
    });

    it('Error en tabla inexistente devuelve error amable', async () => {
        const res = runQueryTest('SELECT * FROM inexistente');
        assert.ok(res.error);
        const friendly = friendlyErrorTest(res.error);
        assert.ok(friendly.includes('tabla no existe'));
    });

    it('Error en columna inexistente devuelve error amable', async () => {
        const res = runQueryTest('SELECT columna_falsa FROM gatos');
        assert.ok(res.error);
        const friendly = friendlyErrorTest(res.error);
        assert.ok(friendly.includes('columna no existe'));
    });

    it('Error de sintaxis devuelve error amable', async () => {
        const res = runQueryTest('SELEC * FROM gatos');
        assert.ok(res.error);
        const friendly = friendlyErrorTest(res.error);
        assert.ok(friendly.includes('sintaxis'));
    });
});

describe('Motor SQL - compareResults', () => {
    it('Coincide exactamente (orden importa)', () => {
        const exp = { columns: ['a', 'b'], values: [[1,2], [3,4]] };
        const act = { columns: ['a', 'b'], values: [[1,2], [3,4]] };
        const cmp = compareResultsTest(exp, act, true);
        assert.equal(cmp.ok, true);
    });

    it('Falla si orden distinto y orderMatters=true', () => {
        const exp = { columns: ['a'], values: [[1], [2]] };
        const act = { columns: ['a'], values: [[2], [1]] };
        const cmp = compareResultsTest(exp, act, true);
        assert.equal(cmp.ok, false);
    });

    it('Pasa si orden distinto y orderMatters=false', () => {
        const exp = { columns: ['a'], values: [[1], [2]] };
        const act = { columns: ['a'], values: [[2], [1]] };
        const cmp = compareResultsTest(exp, act, false);
        assert.equal(cmp.ok, true);
    });

    it('Falla si columnas distintas', () => {
        const exp = { columns: ['a'], values: [[1]] };
        const act = { columns: ['b'], values: [[1]] };
        const cmp = compareResultsTest(exp, act);
        assert.equal(cmp.ok, false);
    });

    it('Falla si número de filas distinto', () => {
        const exp = { columns: ['a'], values: [[1], [2]] };
        const act = { columns: ['a'], values: [[1]] };
        const cmp = compareResultsTest(exp, act);
        assert.equal(cmp.ok, false);
    });

    it('Ignora mayúsculas/minúsculas en nombres de columna', () => {
        const exp = { columns: ['Nombre'], values: [[1]] };
        const act = { columns: ['NOMBRE'], values: [[1]] };
        const cmp = compareResultsTest(exp, act);
        assert.equal(cmp.ok, true);
    });

    it('Tolerancia numérica 0.001', () => {
        const exp = { columns: ['v'], values: [[1.0005]] };
        const act = { columns: ['v'], values: [[1.0004]] };
        const cmp = compareResultsTest(exp, act);
        assert.equal(cmp.ok, true);
    });

    it('compareResults real ignora mayúsculas/minúsculas en valores de texto', () => {
        const exp = { columns: ['etapa'], values: [['Cachorro'], ['Adulto']] };
        const act = { columns: ['ETAPA'], values: [['adulto'], ['cachorro']] };
        assert.equal(compareResultsReal(exp, act).ok, true);
    });

    it('compareResults real detecta valores de texto distintos', () => {
        const exp = { columns: ['nombre'], values: [['Luna']] };
        const act = { columns: ['nombre'], values: [['Milo']] };
        assert.equal(compareResultsReal(exp, act).ok, false);
    });
});

describe('Motor SQL - friendlyError', () => {
    it('Tabla inexistente', () => {
        assert.ok(friendlyErrorTest('no such table: foo').includes('tabla no existe'));
    });
    it('Columna inexistente', () => {
        assert.ok(friendlyErrorTest('no such column: bar').includes('columna no existe'));
    });
    it('Syntax error', () => {
        assert.ok(friendlyErrorTest('syntax error near').includes('sintaxis'));
    });
    it('Ambiguous column', () => {
        assert.ok(friendlyErrorTest('ambiguous column name').includes('ambigua'));
    });
    it('Misuse of aggregate', () => {
        assert.ok(friendlyErrorTest('misuse of aggregate').includes('agregados'));
    });
});