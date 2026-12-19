/**
 * Prepara el proyecto para GitHub Pages.
 * Crea .nojekyll y verifica que todo está listo.
 */

import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

async function main() {
    console.log(' Preparando para GitHub Pages...\n');

    // 1. Crear .nojekyll
    await writeFile(join(ROOT, '.nojekyll'), '');
    console.log('OK .nojekyll creado');

    // 2. Verificar archivos esenciales
    const essential = [
        'index.html',
        'styles.css',
        'src/app.js',
        'src/engine.js',
        'src/levels.js',
        'src/database.sql',
        'src/progress.js',
        'src/help-cards.js',
        'src/sprites.js',
        'src/audio.js',
        'src/scene.js',
        'src/start-screen.js',
        'src/icons.js',
        'vendor/sql-wasm.js',
        'vendor/sql-wasm.wasm',
        'vendor/sql-wasm-browser.js',
        'vendor/sql-wasm-browser.wasm',
        'vendor/sql.js.LICENSE',
        'LICENSE',
        'THIRD_PARTY_NOTICES.md',
        'README.md',
        'MAPA.md'
    ];

    for (const f of essential) {
        try {
            await readFile(join(ROOT, f));
            console.log(`OK ${f}`);
        } catch {
            console.log(`ERROR FALTA: ${f}`);
        }
    }

    // 3. Verificar que index.html no tiene referencias a node_modules
    const html = await readFile(join(ROOT, 'index.html'), 'utf-8');
    if (html.includes('node_modules')) {
        console.log('AVISO  index.html referencia node_modules (debería usar vendor/)');
    } else {
        console.log('OK index.html usa rutas correctas');
    }

    console.log('\n Para deploy en GitHub Pages:');
    console.log('   1. Haz push a master');
    console.log('   2. En Settings > Pages: Source = "Deploy from a branch", Branch = "master", Folder = "/ (root)"');
    console.log('   3. URL: https://federicopantalone.github.io/Juego-SQL/');
}

main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});