/**
 * Verifica las reglas visuales del rediseño pixel art pastel:
 * sin border-radius, sin emojis y sin recursos de terceros en el código propio.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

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
    'src/audio.js',
    'src/start-screen.js'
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

    it('la cabecera usa el logo de base de datos con ojos grandes y cola, y el logotipo CODE SHELTER', async () => {
        const html = await readFile(join(ROOT, 'index.html'), 'utf-8');
        const icons = await readFile(join(ROOT, 'src/icons.js'), 'utf-8');
        const app = await readFile(join(ROOT, 'src/app.js'), 'utf-8');

        assert.ok(html.includes('<title>CODE SHELTER</title>'), 'El título debe ser CODE SHELTER');
        assert.equal(html.includes('SQL Shelter'), false, 'No debe quedar la marca SQL Shelter');
        assert.ok(html.includes('class="brand-code"'), 'CODE debe tener estilo propio de logotipo');
        assert.ok(html.includes('class="brand-shelter"'), 'SHELTER debe tener estilo propio de logotipo');
        assert.equal(html.includes('brand-sql'), false, 'La marca antigua SQL no debe usarse');
        assert.equal(html.includes('id="folder-btn"'), false, 'La cabecera no debe tener el botón de cuaderno (ya está el fichero en escena)');
        assert.ok(icons.includes("case 'shelter-logo'"), 'Falta el icono shelter-logo');
        assert.ok(icons.includes('ojos grandes'), 'El logo debe describirse con ojos grandes');
        assert.ok(icons.includes('cola'), 'El logo debe incluir una cola claramente visible');
        assert.ok(app.includes("getIconDataURL('shelter-logo'"), 'La cabecera debe usar el logo de base de datos con ojos y cola');
        assert.ok(app.includes('CODE SHELTER'), 'La app debe usar la marca CODE SHELTER');
    });

    it('la pantalla de inicio muestra el refugio exterior con Jugar, Opciones y fundido por pasos', async () => {
        const html = await readFile(join(ROOT, 'index.html'), 'utf-8');
        const css = await readFile(join(ROOT, 'styles.css'), 'utf-8');
        const start = await readFile(join(ROOT, 'src/start-screen.js'), 'utf-8');
        const app = await readFile(join(ROOT, 'src/app.js'), 'utf-8');

        assert.ok(html.includes('id="start-screen"'));
        assert.ok(html.includes('id="start-canvas"'));
        assert.ok(html.includes('id="start-play-btn"'));
        assert.ok(html.includes('id="start-options-btn"'));
        assert.ok(start.includes('CODE SHELTER'), 'El cartel del refugio debe mostrar CODE SHELTER');
        assert.ok(start.includes('startScreen') || start.includes('startStartScreen'), 'Falta el ciclo de animación de la pantalla de inicio');
        assert.ok(start.includes('drawCatInWindow') && start.includes('drawDogInWindow') && start.includes('drawRabbitInWindow') && start.includes('drawBirdInWindow'), 'Las ventanas deben tener mascotas');
        assert.ok(css.includes('.start-screen'), 'Falta el estilo de la pantalla de inicio');
        assert.ok(/\.start-screen\.leaving\s*\{[^}]*animation:[^;]*steps\(/s.test(css), 'El fundido de salida debe usar steps()');
        assert.ok(app.includes('startGameFromStart'), 'Jugar debe ocultar la pantalla de inicio');
        assert.ok(app.includes('startOptionsBtn'), 'Opciones de la pantalla de inicio debe abrir el modal');
    });

    it('el popup de opciones tiene fondo amarillo, botones naranjas, menú lateral y preferencias globales', async () => {
        const html = await readFile(join(ROOT, 'index.html'), 'utf-8');
        const css = await readFile(join(ROOT, 'styles.css'), 'utf-8');
        const app = await readFile(join(ROOT, 'src/app.js'), 'utf-8');

        assert.ok(html.includes('id="settings-modal"'));
        assert.ok(html.includes('id="options-btn"'), 'Debe haber un botón Opciones dentro del juego');
        assert.ok(html.includes('data-settings-section="dificultad"'));
        assert.ok(html.includes('data-settings-section="sonido"'));
        assert.ok(html.includes('data-settings-section="pantalla"'));
        assert.ok(html.includes('id="settings-difficulty"'));
        assert.ok(html.includes('id="settings-music-toggle"'));
        assert.ok(html.includes('id="settings-sfx-toggle"'));
        assert.ok(html.includes('id="settings-music-volume"'));
        assert.ok(html.includes('id="settings-sfx-volume"'));
        assert.ok(html.includes('id="settings-wide-toggle"'));

        const settings = css.match(/\.settings-window\s*\{([^}]*)\}/);
        assert.ok(settings, 'Falta la regla .settings-window');
        assert.ok(settings[1].includes('var(--options-yellow)'), 'El fondo del popup debe ser amarillo');
        assert.ok(settings[1].includes('text-align: center'), 'El texto del popup debe estar centrado');
        assert.ok(settings[1].includes('font-weight: 700'), 'El texto del popup debe ser más grueso');
        assert.ok(css.includes('--options-yellow:'), 'Falta la variable de fondo amarillo');
        assert.ok(css.includes('--options-orange:'), 'Falta la variable de botones naranjas');
        assert.ok(/\.settings-nav-item\s*\{[^}]*background:\s*var\(--options-orange\)/s.test(css), 'El menú lateral debe usar botones naranjas');
        assert.ok(app.includes('openSettings') && app.includes('closeSettings'));
        assert.ok(app.includes('settingsOpenedFromGame'), 'La pantalla de inicio debe quedar visible de fondo al abrir opciones desde el juego');
        assert.ok(app.includes('setMusicVolume') && app.includes('setSfxVolume'), 'Faltan los volúmenes de música y efectos');
        assert.ok(app.includes('wideView'), 'Falta la preferencia de vista amplia');
    });

    it('el monitor del refugio concentra Casos, Libros, Gatos y Progreso y libera el ancho del escenario', async () => {
        const html = await readFile(join(ROOT, 'index.html'), 'utf-8');
        const css = await readFile(join(ROOT, 'styles.css'), 'utf-8');
        const { document } = new JSDOM(html).window;
        const monitorUi = document.getElementById('monitor-ui');
        assert.ok(monitorUi, 'Falta #monitor-ui');

        for (const id of ['monitor-info-casos', 'monitor-info-libros', 'monitor-info-gatos', 'monitor-info-progreso']) {
            const view = document.getElementById(id);
            assert.ok(view, `Falta la vista ${id}`);
            assert.equal(monitorUi.contains(view), true, `${id} debe estar dentro del monitor`);
            assert.ok(view.classList.contains('monitor-view'), `${id} debe ser una vista del monitor`);
        }

        // La información que antes estaba en la sidebar vive ahora dentro del monitor
        for (const id of ['level-list', 'schema-content', 'cat-gallery', 'stats-basico', 'stats-intermedio', 'stats-avanzado', 'stats-experto']) {
            const el = document.getElementById(id);
            assert.ok(el, `Falta #${id}`);
            assert.equal(monitorUi.contains(el), true, `#${id} debe estar dentro del monitor`);
        }

        assert.equal(document.querySelector('.sidebar'), null, 'La sidebar izquierda ya no debe existir');
        const tabs = [...document.querySelectorAll('#monitor-tabs .monitor-tab')].map(tab => tab.textContent.trim());
        assert.deepEqual(tabs, ['Editor', 'Casos', 'Libros', 'Gatos', 'Progreso']);

        const main = css.match(/\.main\s*\{([^}]*)\}/);
        assert.ok(main, 'Falta la regla .main');
        assert.ok(main[1].includes('grid-template-columns: minmax(0, 1fr)'), 'El juego debe ocupar una sola columna ancha');
        assert.ok(css.includes('body.wide-view .main'), 'Falta el modo de vista amplia');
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

    it('el monitor contiene el editor, la pista y la base de datos (la carpeta está en la escena)', async () => {
        const html = await readFile(join(ROOT, 'index.html'), 'utf-8');
        const { document } = new JSDOM(html).window;
        const monitorUi = document.getElementById('monitor-ui');
        assert.ok(monitorUi, 'Falta el contenedor del monitor');

        // Editor, pista y BD siguen dentro del monitor
        for (const id of ['practice-box', 'hint-card', 'db-viewer']) {
            const view = document.getElementById(id);
            assert.ok(view, `Falta la vista ${id}`);
            assert.equal(monitorUi.contains(view), true, `${id} debe estar dentro de #monitor-ui`);
            assert.ok(view.classList.contains('monitor-view'), `${id} debe ser una vista del monitor`);
        }

        // La carpeta ahora está FUERA del monitor, en la escena (stage)
        const folderOverlay = document.getElementById('folder-overlay');
        assert.ok(folderOverlay, 'Falta la carpeta de tarjetas');
        assert.equal(monitorUi.contains(folderOverlay), false, 'La carpeta NO debe estar dentro de #monitor-ui');
        assert.ok(!folderOverlay.classList.contains('monitor-view'), 'La carpeta no es una vista del monitor');
        const stage = document.getElementById('stage');
        assert.ok(stage?.contains(folderOverlay), 'La carpeta debe estar dentro del escenario (#stage)');
    });

    it('las tarjetas no usan scroll interno ni recortan su contenido', async () => {
        const css = await readFile(join(ROOT, 'styles.css'), 'utf-8');
        const selectors = ['.card-scroll', '.folder-cards', '.help-card p', '.hint-card-text'];

        for (const selector of selectors) {
            const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const rule = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'g');
            const blocks = [...css.matchAll(rule)].map(match => match[1]);
            assert.ok(blocks.length > 0, `No se encontró la regla ${selector}`);
            for (const block of blocks) {
                assert.equal(/overflow(?:-y)?\s*:\s*(?:auto|scroll)/i.test(block), false, `${selector} no debe tener scroll`);
            }
        }

        const learning = css.match(/\.learning-card\s*\{([^}]*)\}/);
        assert.ok(learning, 'Falta la regla .learning-card');
        const width = Number.parseFloat(learning[1].match(/width:\s*([\d.]+)%/)?.[1] || '0');
        const height = Number.parseFloat(learning[1].match(/height:\s*([\d.]+)%/)?.[1] || '0');
        assert.ok(width >= 50, 'La tarjeta de lección debe ser más ancha');
        assert.ok(height >= 90, 'La tarjeta de lección debe ser más alta');
    });

    it('la pista, la carpeta y la base de datos son vistas internas y no ventanas fijas', async () => {
        const css = await readFile(join(ROOT, 'styles.css'), 'utf-8');

        for (const selector of ['.hint-card', '.folder-overlay', '.db-viewer']) {
            const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const blocks = [...css.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'g'))].map(match => match[1]);
            assert.ok(blocks.length > 0, `No se encontró la regla ${selector}`);
            assert.equal(/position\s*:\s*fixed/i.test(blocks.join('\n')), false, `${selector} no debe ser una ventana fija`);
        }

        const monitor = css.match(/\.monitor-ui\s*\{([^}]*)\}/);
        assert.ok(monitor, 'Falta la regla .monitor-ui');
        assert.ok(monitor[1].includes('left: 24.4%'));
        assert.ok(monitor[1].includes('top: 6.7%'));
        assert.ok(monitor[1].includes('width: 68.8%'));
        assert.ok(monitor[1].includes('height: 62.2%'));
    });

    it('la hoja de estilos usa la paleta Refugio Cálido y animaciones por pasos', async () => {
        const css = await readFile(join(ROOT, 'styles.css'), 'utf-8');
        // Paleta Refugio Cálido: madera oscura, pizarra, pergamino, terracota, salvia, ámbar, azul suave, lila
        for (const color of ['#231F20', '#3A2E2B', '#F4EBD9', '#D96B43', '#5F8D68', '#E3A84B', '#A8D8EA', '#C9B6E4']) {
            assert.ok(css.toUpperCase().includes(color.toUpperCase()), `Falta el color ${color}`);
        }
        assert.ok(css.includes('steps('), 'Las animaciones deben usar steps()');
        assert.ok(css.includes('image-rendering: pixelated'));
    });
});
