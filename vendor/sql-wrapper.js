/**
 * Wrapper ESM para sql.js que funciona tanto en Node.js como en navegador.
 * Reexporta initSqlJs desde el módulo UMD original.
 */

// En Node.js, usar el paquete instalado
// En navegador, cargar el script UMD y exponer initSqlJs

let initSqlJsPromise = null;

async function loadSqlJs() {
    if (initSqlJsPromise) return initSqlJsPromise;

    initSqlJsPromise = (async () => {
        // Detectar entorno
        const isNode = typeof process !== 'undefined' && process.versions?.node;

        if (isNode) {
            // Node.js: importar directamente del paquete
            const sqlJs = await import('sql.js');
            return sqlJs.default || sqlJs;
        } else {
            // Navegador: cargar el script UMD desde vendor/
            // Usamos una promesa que se resuelve cuando el script carga
            return new Promise((resolve, reject) => {
                // Verificar si ya está cargado globalmente
                if (window.initSqlJs) {
                    resolve(window.initSqlJs);
                    return;
                }

                const script = document.createElement('script');
                script.src = 'vendor/sql-wasm-browser.js';
                script.onload = () => {
                    if (window.initSqlJs) {
                        resolve(window.initSqlJs);
                    } else {
                        reject(new Error('initSqlJs no expuesto globalmente'));
                    }
                };
                script.onerror = () => reject(new Error('Error cargando sql-wasm.js'));
                document.head.appendChild(script);
            });
        }
    })();

    return initSqlJsPromise;
}

/**
 * Inicializa sql.js y devuelve el módulo SQL.
 * @param {Object} [config] - Configuración opcional (locateFile, etc.)
 * @returns {Promise<Object>} Módulo SQL con Database, etc.
 */
export async function initSqlJs(config = {}) {
    const loader = await loadSqlJs();
    return loader(config);
}

// Para compatibilidad con código que espera export default
export default { initSqlJs };