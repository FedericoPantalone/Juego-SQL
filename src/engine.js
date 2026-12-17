/**
 * Motor SQL - Wrapper alrededor de sql.js (SQLite en WASM)
 * Crea una base de datos fresca por cada ejecución para aislar consultas destructivas.
 * @module engine
 */

import { initSqlJs } from '../vendor/sql-wrapper.js';

/** @type {import('sql.js').Database|null} */
let dbInstance = null;

/** @type {Promise<void>} */
let initPromise = null;

/**
 * Inicializa el motor SQL (carga WASM y crea la BD base).
 * Debe llamarse una vez al arrancar la app.
 * @returns {Promise<void>}
 */
export async function initEngine() {
    if (initPromise) return initPromise;

    initPromise = (async () => {
        const SQL = await initSqlJs({
            locateFile: (file) => `vendor/${file}`
        });

        // Crear BD base con esquema y datos
        const baseDb = new SQL.Database();
        const schemaSql = await fetch('src/database.sql').then(r => r.text());
        baseDb.exec(schemaSql);

        // Serializar a Uint8Array para clonar rápido
        dbInstance = baseDb.export();
    })();

    return initPromise;
}

/**
 * Ejecuta una consulta SQL en una copia fresca de la base de datos.
 * Así las consultas destructivas (DROP, DELETE, UPDATE) no persisten.
 * @param {string} sql - Consulta SQL a ejecutar
 * @returns {Promise<{columns: string[], values: any[][], error?: string}>}
 */
export async function runQuery(sql) {
    await initEngine();

    const SQL = await initSqlJs({
        locateFile: (file) => `vendor/${file}`
    });

    // Clonar BD base para esta ejecución
    const db = new SQL.Database(new Uint8Array(dbInstance));

    try {
        const results = db.exec(sql);

        if (results.length === 0) {
            return { columns: [], values: [] };
        }

        // sql.js devuelve array de result sets; tomamos el primero
        const { columns, values } = results[0];
        return { columns, values };
    } catch (err) {
        return {
            columns: [],
            values: [],
            error: err.message
        };
    }
}

/**
 * Compara dos resultados de consulta (columnas y valores).
 * Orden-insensible salvo que se indique lo contrario.
 * @param {{columns: string[], values: any[][]}} expected
 * @param {{columns: string[], values: any[][]}} actual
 * @param {boolean} orderMatters - Si true, el orden de filas debe coincidir
 * @returns {{ok: boolean, diff: string}}
 */
export function compareResults(expected, actual, orderMatters = false) {
    // Normalizar columnas (ignorar mayúsculas/minúsculas)
    const expCols = expected.columns.map(c => c.toLowerCase());
    const actCols = actual.columns.map(c => c.toLowerCase());

    if (expCols.length !== actCols.length) {
        return { ok: false, diff: `Columnas: esperadas ${expCols.length}, recibidas ${actCols.length}` };
    }

    for (let i = 0; i < expCols.length; i++) {
        if (expCols[i] !== actCols[i]) {
            return { ok: false, diff: `Columna ${i}: esperada "${expCols[i]}", recibida "${actCols[i]}"` };
        }
    }

    const expRows = expected.values;
    const actRows = actual.values;

    if (expRows.length !== actRows.length) {
        return { ok: false, diff: `Filas: esperadas ${expRows.length}, recibidas ${actRows.length}` };
    }

    if (orderMatters) {
        for (let r = 0; r < expRows.length; r++) {
            if (!rowsEqual(expRows[r], actRows[r])) {
                return { ok: false, diff: `Fila ${r} distinta: esperada ${JSON.stringify(expRows[r])}, recibida ${JSON.stringify(actRows[r])}` };
            }
        }
        return { ok: true, diff: '' };
    }

    // Comparación sin orden: cada fila esperada debe tener una coincidente en actual
    const used = new Array(actRows.length).fill(false);
    for (const erow of expRows) {
        let found = false;
        for (let i = 0; i < actRows.length; i++) {
            if (!used[i] && rowsEqual(erow, actRows[i])) {
                used[i] = true;
                found = true;
                break;
            }
        }
        if (!found) {
            return { ok: false, diff: `Fila no encontrada: ${JSON.stringify(erow)}` };
        }
    }
    return { ok: true, diff: '' };
}

/**
 * Compara dos filas valor a valor (con tolerancia numérica).
 * @param {any[]} a
 * @param {any[]} b
 * @returns {boolean}
 */
function rowsEqual(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
        const av = a[i], bv = b[i];
        if (typeof av === 'number' && typeof bv === 'number') {
            if (Math.abs(av - bv) > 0.001) return false;
        } else if (typeof av === 'string' && typeof bv === 'string') {
            // Los valores de texto se comparan sin distinguir mayúsculas/minúsculas.
            // Los nombres propios se filtran en la consulta (columnas sin COLLATE NOCASE).
            if (av.toLowerCase() !== bv.toLowerCase()) return false;
        } else if (av !== bv) {
            return false;
        }
    }
    return true;
}

/**
 * Traduce errores comunes de SQLite a mensajes amables en español.
 * @param {string} errMsg
 * @returns {string}
 */
export function friendlyError(errMsg) {
    const msg = errMsg.toLowerCase();

    if (msg.includes('no such table')) {
        return 'Esa tabla no existe. Revisa el nombre (disponibles: gatos, duenos, adopciones).';
    }
    if (msg.includes('no such column')) {
        return 'Esa columna no existe. Revisa el nombre en el panel "Los libros del refugio".';
    }
    if (msg.includes('syntax error')) {
        return 'Error de sintaxis. ¿Falta una coma, un paréntesis o un punto y coma?';
    }
    if (msg.includes('ambiguous column')) {
        return 'Columna ambigua. Usa alias de tabla (ej: g.nombre) cuando hagas JOIN.';
    }
    if (msg.includes('misuse of aggregate')) {
        return 'No puedes mezclar columnas sueltas con agregados (COUNT, SUM...) sin GROUP BY.';
    }
    if (msg.includes('window functions are not supported')) {
        return 'Tu versión de SQLite no soporta funciones de ventana (ROW_NUMBER, etc.).';
    }

    return `Error SQL: ${errMsg}`;
}