/**
 * Verifica las reglas visuales del rediseño pixel art pastel:
 * sin border-radius, sin emojis y sin recursos de terceros en el código propio.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

const OWN_FILES = [
    'index.html',
    'styles.css',
    'src/app.js',
    'src/scene.js',
    'src/help-cards.js',
    'src/icons.js',
    'src/levels.js',
    'src/progress.js',
    'src/audio.js'
];

const EMOJI_PATTERN = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;

describe('Estilo pixel art pastel', () => {
    it('styles.css no usa border-radius', async () => {
        const css = await readFile(join(ROOT, 'styles.css'), 'utf-8');
        assert.equal(/border-radius\s*:/i.test(css), false);
    });

    it('los archivos propios no contienen emojis', async () => {
        for (const file of OWN_FILES) {
            const content = await readFile(join(ROOT, file), 'utf-8');
            assert.equal(EMOJI_PATTERN.test(content), false, `${file} contiene un emoji`);
        }
    });

    it('index.html no carga recursos externos', async () => {
        const html = await readFile(join(ROOT, 'index.html'), 'utf-8');
        assert.equal(/(?:src|href)\s*=\s*["']https?:\/\//i.test(html), false);
        assert.equal(/fonts\.googleapis\.com|cdn\.|unpkg\.com/i.test(html), false);
    });

    it('la escena incluye el editor dentro del escenario y la carpeta de tarjetas', async () => {
        const html = await readFile(join(ROOT, 'index.html'), 'utf-8');
        const sceneStart = html.indexOf('id="stage"');
        const sceneEnd = html.indexOf('</section>', html.indexOf('class="case-strip"'));
        const stageHtml = html.slice(sceneStart, sceneEnd);

        assert.ok(sceneStart >= 0, 'Falta el escenario');
        assert.ok(stageHtml.includes('id="scene-canvas"'), 'Falta el canvas de la escena');
        assert.ok(stageHtml.includes('id="practice-box"'), 'El editor debe estar dentro del escenario');
        assert.ok(stageHtml.includes('id="sql-editor"'), 'Falta el editor SQL');
        assert.ok(stageHtml.includes('id="hint-card"'), 'Falta la tarjeta de pista en el escenario');
        assert.ok(stageHtml.includes('id="folder-overlay"'), 'Falta la carpeta de tarjetas en el escenario');
        assert.ok(stageHtml.includes('id="folder-hotspot"'), 'Falta el acceso a la carpeta desde la escena');
        assert.ok(stageHtml.includes('id="folder-tab-note"'), 'Falta la pestaña Mis apuntes');
        assert.ok(stageHtml.includes('id="db-viewer"'), 'Falta el visor de la base de datos');
        assert.ok(stageHtml.includes('id="view-db-btn"'), 'Falta el botón Ver BD en el monitor');
        assert.equal(stageHtml.includes('id="story-box"'), false, 'La tarjeta de historia ya no debe existir');
    });

    it('la hoja de estilos usa la paleta pastel y animaciones por pasos', async () => {
        const css = await readFile(join(ROOT, 'styles.css'), 'utf-8');
        for (const color of ['#2E2B3A', '#3B374D', '#FFF6E9', '#F7B7C9', '#A8D8EA', '#C9B6E4', '#B8E6D2']) {
            assert.ok(css.toUpperCase().includes(color.toUpperCase()), `Falta el color ${color}`);
        }
        assert.ok(css.includes('steps('), 'Las animaciones deben usar steps()');
        assert.ok(css.includes('image-rendering: pixelated'));
    });
});
