/**
 * SQL Quest: El Refugio - Aplicación principal.
 * Inicializa UI, conecta motor, niveles, progreso, sprites, audio y escena.
 * @module app
 */

import { initEngine, runQuery, friendlyError, compareResults } from './engine.js';
import { LEVELS, getLevel, getLevelsByDifficulty, validateLevel } from './levels.js';
import { loadProgress, saveProgress, markSolved, isSolved, getNextUnsolved, getDifficultyStats, setAudioPrefs } from './progress.js';
import { generateCatSprite, getCatSpriteDataURL, generateDuenoSprite, generateAdoptionSprite, warmupSpriteCache } from './sprites.js';
import { initAudio, onUserInteraction, setMusicEnabled, setSfxEnabled, getAudioPrefs, playClick, playSuccess, playError, playHint, playUnlock, playClientEnter, playClientExit } from './audio.js';
import { generateIcon, getIconDataURL, injectIcons } from './icons.js';
import { initScene, setSceneMode, getSceneMode, startClientEntrance, startClientExit, startClientReaction, startClientEntrance as startClient, getSceneCanvas } from './scene.js';

// ============================================
// ESTADO GLOBAL DE LA UI
// ============================================

/** @type {import('./levels.js').Level|null} */
let currentLevel = null;

/** @type {'basico'|'intermedio'|'avanzado'|'experto'} */
let currentDifficulty = 'basico';

/** @type {number} */
let hintIndex = 0;

/** @type {boolean} */
let usedHelp = false;

/** @type {'lesson'|'story'|'practice'} */
let learningStep = 'lesson';

/** @type {number} */
let lessonScrollPosition = 0;

// ============================================
// ELEMENTOS DOM (cacheados)
// ============================================

/** @type {Record<string, HTMLElement>} */
const $ = {};

function cacheDom() {
    $.difficultyTabs = document.getElementById('difficulty-tabs');
    $.levelList = document.getElementById('level-list');
    $.schemaPanel = document.getElementById('schema-panel');
    $.schemaContent = document.getElementById('schema-content');
    $.promptText = document.getElementById('prompt-text');
    $.editor = document.getElementById('sql-editor');
    $.runBtn = document.getElementById('run-btn');
    $.clearBtn = document.getElementById('clear-btn');
    $.hintBtn = document.getElementById('hint-btn');
    $.solutionBtn = document.getElementById('solution-btn');
    $.resultPanel = document.getElementById('result-panel');
    $.resultTable = document.getElementById('result-table');
    $.resultMessage = document.getElementById('result-message');
    $.explanationBox = document.getElementById('explanation-box');
    $.nextLevelBtn = document.getElementById('next-level-btn');
    $.caseCharacter = document.getElementById('case-character');
    $.catGallery = document.getElementById('cat-gallery');
    $.catModal = document.getElementById('cat-modal');
    $.catModalContent = document.getElementById('cat-modal-content');
    $.statsBasico = document.getElementById('stats-basico');
    $.statsIntermedio = document.getElementById('stats-intermedio');
    $.statsAvanzado = document.getElementById('stats-avanzado');
    $.statsExperto = document.getElementById('stats-experto');
    $.musicToggle = document.getElementById('music-toggle');
    $.sfxToggle = document.getElementById('sfx-toggle');
    $.soundBtn = document.getElementById('sound-btn');
    // Iconos en botones
    $.musicIcon = document.getElementById('music-icon');
    $.sfxIcon = document.getElementById('sfx-icon');
    $.runIcon = document.getElementById('run-icon');
    $.clearIcon = document.getElementById('clear-icon');
    $.hintIcon = document.getElementById('hint-icon');
    $.solutionIcon = document.getElementById('solution-icon');
    $.nextIcon = document.getElementById('next-icon');

    // Nuevos elementos para el flujo de aprendizaje
    $.lessonBox = document.getElementById('lesson-box');
    $.storyBox = document.getElementById('story-box');
    $.practiceBox = document.getElementById('practice-box');
    $.lessonContent = document.getElementById('lesson-content');
    $.storyContent = document.getElementById('story-content');
    $.lessonNextBtn = document.getElementById('lesson-next-btn');
    $.storyNextBtn = document.getElementById('story-next-btn');
    $.editorWrap = document.getElementById('editor-wrap');
    $.sceneCanvas = document.getElementById('scene-canvas');
}

// ============================================
// INICIALIZACIÓN
// ============================================

/** Arranca la aplicación. */
export async function initApp() {
    cacheDom();
    await initEngine();
    await initAudio();

    // Inyectar iconos (pre-generar y cachear)
    injectIcons();

    // Establecer src de iconos en botones
    $.musicIcon.src = getIconDataURL('note', 18);
    $.sfxIcon.src = getIconDataURL('speaker-on', 18);
    $.runIcon.src = getIconDataURL('play', 18);
    $.clearIcon.src = getIconDataURL('trash', 18);
    $.hintIcon.src = getIconDataURL('bulb', 18);
    $.solutionIcon.src = getIconDataURL('eye', 18);
    $.nextIcon.src = getIconDataURL('arrow-right', 18);

    // Cargar progreso y preferencias
    const progress = loadProgress();
    currentDifficulty = progress.currentDifficulty || 'basico';
    const audioPrefs = getAudioPrefs();
    $.musicToggle.checked = audioPrefs.musicEnabled;
    $.sfxToggle.checked = audioPrefs.soundEnabled;

    // Inicializar escena pixel art
    if ($.sceneCanvas) {
        initScene($.sceneCanvas);
    }

    // Warmup sprites
    const cats = await fetchCats();
    warmupSpriteCache(cats);

    // Render inicial
    renderDifficultyTabs();
    renderLevelList();
    renderStats();
    renderCatGallery(cats);
    selectLevel(getNextUnsolved(getLevelsByDifficulty(currentDifficulty))?.id || 1);

    // Event listeners
    bindEvents();

    // Activar sonido en primera interacción
    document.body.addEventListener('click', onUserInteraction, { once: true });
}

/** Obtiene la lista de gatos de la BD para la galería. */
async function fetchCats() {
    const res = await runQuery('SELECT id, nombre, color, adoptado FROM gatos ORDER BY id');
    return res.values.map(([id, nombre, color, adoptado]) => ({ id, nombre, color, adoptado }));
}

// ============================================
// FLUJO DE APRENDIZAJE (3 pasos)
// ============================================

/** Selecciona y muestra un nivel - inicia en paso 1 (lección). */
function selectLevel(levelId) {
    const level = getLevel(levelId);
    if (!level) return;

    currentLevel = level;
    hintIndex = 0;
    usedHelp = false;
    learningStep = 'lesson';

    // Actualizar lista
    renderLevelList();

    // Mostrar personaje
    const caseCharacterEl = document.getElementById('case-character');
    if (caseCharacterEl) caseCharacterEl.textContent = level.character;

    // Cambiar a modo historia en la escena (ver mostrador)
    setSceneMode('story');

    // Iniciar entrada del cliente con la historia
    startClientEntrance(level.character, level.story);

    // Mostrar paso 1: Lección
    showLearningStep('lesson');

    // Limpiar editor y resultados
    $.editor.value = '';
    hideResult();

    // Scroll al editor
    $.editor.focus();
}

/** Muestra u oculta los 3 pasos de aprendizaje. */
function showLearningStep(step) {
    learningStep = step;

    // Ocultar todos
    if ($.lessonBox) $.lessonBox.classList.add('hidden');
    if ($.storyBox) $.storyBox.classList.add('hidden');
    if ($.practiceBox) $.practiceBox.classList.add('hidden');
    if ($.editorWrap) $.editorWrap.classList.add('hidden');

    // Actualizar botones de navegación
    if ($.lessonNextBtn) $.lessonNextBtn.classList.add('hidden');
    if ($.storyNextBtn) $.storyNextBtn.classList.add('hidden');

    switch (step) {
        case 'lesson':
            if ($.lessonBox) $.lessonBox.classList.remove('hidden');
            if ($.lessonNextBtn) $.lessonNextBtn.classList.remove('hidden');
            setSceneMode('story'); // Ver mostrador
            break;
        case 'story':
            if ($.storyBox) $.storyBox.classList.remove('hidden');
            if ($.storyNextBtn) $.storyNextBtn.classList.remove('hidden');
            setSceneMode('story'); // Ver mostrador con cliente
            break;
        case 'practice':
            if ($.practiceBox) $.practiceBox.classList.remove('hidden');
            if ($.editorWrap) $.editorWrap.classList.remove('hidden');
            setSceneMode('practice'); // Zoom a la computadora
            break;
    }

    // Renderizar contenido del paso actual
    if (currentLevel) {
        renderCurrentStep();
    }
}

/** Renderiza el contenido del paso actual. */
function renderCurrentStep() {
    if (!currentLevel) return;

    if (learningStep === 'lesson' && $.lessonContent) {
        $.lessonContent.innerHTML = formatLesson(currentLevel.lesson);
    } else if (learningStep === 'story' && $.storyContent) {
        $.storyContent.innerHTML = formatStory(currentLevel.story);
    } else if (learningStep === 'practice' && $.promptText) {
        $.promptText.innerHTML = formatTask(currentLevel.task);
    }
}

/** Avanza al siguiente paso de aprendizaje. */
function nextLearningStep() {
    if (learningStep === 'lesson') {
        showLearningStep('story');
    } else if (learningStep === 'story') {
        showLearningStep('practice');
        // Iniciar entrada del cliente si no ha entrado
        if (currentLevel && getSceneMode() === 'story') {
            // El cliente ya entró con selectLevel
        }
    }
}

/** Formatea la tarea con las mismas reglas que la lección. */
function formatTask(text) {
    return formatLesson(text);
}

/** Formatea la lección con markdown simple. */
function formatLesson(text) {
    return text
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`(.+?)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
}

/** Formatea la historia. */
function formatStory(text) {
    return text
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
}

// ============================================
// RENDERIZADO
// ============================================

function renderDifficultyTabs() {
    const difficulties = [
        { id: 'basico', label: 'Básico', icon: 'cat' },
        { id: 'intermedio', label: 'Intermedio', icon: 'cat-filled' },
        { id: 'avanzado', label: 'Avanzado', icon: 'paw' },
        { id: 'experto', label: 'Experto', icon: 'trophy' }
    ];

    $.difficultyTabs.innerHTML = difficulties.map(d => `
        <button class="diff-tab ${d.id === currentDifficulty ? 'active' : ''}" data-diff="${d.id}">
            <img class="diff-icon" src="${getIconDataURL(d.icon, 20)}" alt="" aria-hidden="true"> ${d.label}
        </button>
    `).join('');
}

function renderLevelList() {
    const levels = getLevelsByDifficulty(currentDifficulty);
    const progress = loadProgress();

    $.levelList.innerHTML = levels.map(lvl => {
        const solved = progress.solved.includes(lvl.id);
        const withHelp = progress.withHelp.includes(lvl.id);
        const isCurrent = currentLevel?.id === lvl.id;
        const locked = lvl.id > 1 && !progress.solved.includes(lvl.id - 1);

        return `
            <button class="level-item ${solved ? 'solved' : ''} ${withHelp ? 'with-help' : ''} ${isCurrent ? 'current' : ''} ${locked ? 'locked' : ''}"
                    data-level="${lvl.id}" ${locked ? 'disabled' : ''}>
                <span class="level-num">Caso ${lvl.id}</span>
                <span class="level-title">${lvl.title}</span>
                ${solved ? `<span class="level-badge" title="Resuelto"><img src="${getIconDataURL('check', 14)}" alt="Resuelto" aria-hidden="true"></span>` : ''}
                ${withHelp ? `<span class="level-badge help" title="Con ayuda"><img src="${getIconDataURL('bulb', 14)}" alt="Ayuda" aria-hidden="true"></span>` : ''}
                ${locked ? `<span class="level-lock" title="Bloqueado"><img src="${getIconDataURL('lock', 14)}" alt="Bloqueado" aria-hidden="true"></span>` : ''}
            </button>
        `;
    }).join('');
}

function renderStats() {
    const stats = getDifficultyStats(LEVELS);
    for (const [diff, { solved, total }] of Object.entries(stats)) {
        const el = document.getElementById(`stats-${diff}`);
        if (el) el.textContent = `${solved}/${total}`;
    }
}

function getColorSwatch(color) {
    const map = { negro: '#2d2d2d', naranja: '#f07a1a', blanco: '#f0f0f0', gris: '#7a7a7a', atigrado: '#5d4037' };
    return map[color] || '#888';
}

function showResult(html, isSuccess) {
    $.resultPanel.classList.remove('hidden', 'success', 'error');
    $.resultPanel.classList.add(isSuccess ? 'success' : 'error');
    $.resultMessage.innerHTML = html;
}

function hideResult() {
    $.resultPanel.classList.add('hidden');
    $.resultPanel.classList.remove('success', 'error');
    $.explanationBox.classList.add('hidden');
    $.nextLevelBtn.classList.add('hidden');
}

function renderResultTable(columns, values) {
    if (!columns.length || !values.length) {
        $.resultTable.innerHTML = '<p class="empty-result">(sin resultados)</p>';
        return;
    }
    const thead = `<thead><tr>${columns.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>`;
    const tbody = `<tbody>${values.map(row => `<tr>${row.map(v => `<td>${escapeHtml(v === null ? 'NULL' : v)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    $.resultTable.innerHTML = `<table>${thead}${tbody}</table>`;
}

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// ============================================
// LÓGICA DE NIVELES
// ============================================

/** Ejecuta la consulta del usuario y valida. */
async function runUserQuery() {
    if (!currentLevel) return;

    const sql = $.editor.value.trim();
    if (!sql) {
        showResult('<strong>Escribe una consulta SQL primero.</strong>', false);
        playError();
        return;
    }

    playClick();

    const validation = await validateLevel(currentLevel.id, sql);

    if (validation.userResult.error) {
        const msg = friendlyError(validation.userResult.error);
        showResult(`<strong>Error:</strong> ${escapeHtml(msg)}`, false);
        renderResultTable([], []);
        playError();
        return;
    }

    renderResultTable(validation.userResult.columns, validation.userResult.values);

    if (validation.ok) {
        // ¡ÉXITO!
        showResult(`<strong>¡Caso resuelto!</strong> ${escapeHtml(validation.diff)}`, true);
        $.explanationBox.classList.remove('hidden');
        $.explanationBox.innerHTML = `
            <h4>Qué has aprendido: ${escapeHtml(currentLevel.concept)}</h4>
            <p>${escapeHtml(currentLevel.explanation)}</p>
        `;
        $.nextLevelBtn.classList.remove('hidden');

        // Reacción del cliente
        startClientReaction();
        setSceneMode('success');

        markSolved(currentLevel.id, usedHelp);
        renderLevelList();
        renderStats();
        playSuccess();
    } else {
        // FALLO
        showResult(`<strong>No coincide.</strong> ${escapeHtml(validation.diff)}`, false);
        $.explanationBox.classList.add('hidden');
        $.nextLevelBtn.classList.add('hidden');
        playError();
    }
}

/** Pasa al siguiente nivel de la dificultad actual. */
function goToNextLevel() {
    const levels = getLevelsByDifficulty(currentDifficulty);
    const idx = levels.findIndex(l => l.id === currentLevel?.id);
    if (idx >= 0 && idx + 1 < levels.length) {
        selectLevel(levels[idx + 1].id);
    }
}

/** Muestra la siguiente pista. */
function showNextHint() {
    if (!currentLevel || hintIndex >= currentLevel.hints.length) return;
    usedHelp = true;
    const hint = currentLevel.hints[hintIndex];
    hintIndex++;
    showResult(`<strong>Pista ${hintIndex}:</strong> ${escapeHtml(hint)}`, false);
    playHint();
}

/** Muestra la solución completa. */
function showSolution() {
    if (!currentLevel) return;
    usedHelp = true;
    $.editor.value = currentLevel.solution;
    showResult(`<strong>Solución:</strong><br><code>${escapeHtml(currentLevel.solution)}</code>`, false);
    playHint();
}

/** Limpia el editor. */
function clearEditor() {
    $.editor.value = '';
    hideResult();
    $.editor.focus();
    playClick();
}

// ============================================
// ESQUEMA Y DATOS (panel izquierdo)
// ============================================

function renderSchema() {
    const schemaHtml = `
        <h4>Los libros del refugio</h4>
        <div class="schema-tabs">
            <button class="schema-tab active" data-table="gatos"><img src="${getIconDataURL('cat', 16)}" alt="" aria-hidden="true"> Gatos</button>
            <button class="schema-tab" data-table="duenos"><img src="${getIconDataURL('home', 16)}" alt="" aria-hidden="true"> Dueños</button>
            <button class="schema-tab" data-table="adopciones"><img src="${getIconDataURL('database', 16)}" alt="" aria-hidden="true"> Adopciones</button>
        </div>
        <div id="schema-table-content"></div>
    `;
    $.schemaContent.innerHTML = schemaHtml;

    // Tabs del esquema
    $.schemaContent.querySelectorAll('.schema-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            $.schemaContent.querySelectorAll('.schema-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderSchemaTable(btn.dataset.table);
        });
    });

    renderSchemaTable('gatos');
}

async function renderSchemaTable(table) {
    const container = document.getElementById('schema-table-content');
    const res = await runQuery(`PRAGMA table_info(${table})`);
    const cols = res.values.map(r => ({ name: r[1], type: r[2] }));

    let html = `<h5>Tabla: <code>${escapeHtml(table)}</code></h5>
        <table class="schema-table"><thead><tr><th>Columna</th><th>Tipo</th></tr></thead><tbody>`;
    for (const c of cols) {
        html += `<tr><td><code>${escapeHtml(c.name)}</code></td><td>${escapeHtml(c.type)}</td></tr>`;
    }
    html += '</tbody></table>';

    // Botón ver datos
    html += `<button class="view-data-btn" data-table="${table}"><img src="${getIconDataURL('eye', 14)}" alt="" aria-hidden="true"> Ver datos (LIMIT 5)</button>`;
    container.innerHTML = html;

    container.querySelector('.view-data-btn').addEventListener('click', async () => {
        const data = await runQuery(`SELECT * FROM ${table} LIMIT 5`);
        renderDataPreview(table, data.columns, data.values);
    });
}

function renderDataPreview(table, columns, values) {
    const container = document.getElementById('schema-table-content');
    const thead = `<thead><tr>${columns.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>`;
    const tbody = `<tbody>${values.map(row => `<tr>${row.map(v => `<td>${escapeHtml(v === null ? 'NULL' : v)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    container.innerHTML = `
        <h5>Datos de <code>${escapeHtml(table)}</code> (primeras 5 filas)</h5>
        <table class="data-preview">${thead}${tbody}</table>
        <button class="back-schema-btn"><img src="${getIconDataURL('arrow-right', 14)}" alt="" aria-hidden="true" style="transform: rotate(180deg);"> Volver al esquema</button>
    `;
    container.querySelector('.back-schema-btn').addEventListener('click', renderSchema);
}

// ============================================
// GALERÍA Y FICHAS DE GATOS
// ============================================

function renderCatGallery(cats) {
    $.catGallery.innerHTML = cats.map(cat => `
        <div class="cat-card" data-cat-id="${cat.id}">
            <canvas class="cat-sprite" width="64" height="64"></canvas>
            <div class="cat-info">
                <span class="cat-name">${cat.nombre}</span>
                <span class="cat-color" style="background:${getColorSwatch(cat.color)}" title="${cat.color}"></span>
            </div>
            ${cat.adoptado ? `<span class="cat-adopted" title="Adoptado"><img src="${getIconDataURL('home', 14)}" alt="Adoptado" aria-hidden="true"></span>` : ''}
        </div>
    `).join('');

    $.catGallery.querySelectorAll('.cat-card').forEach(card => {
        const catId = parseInt(card.dataset.catId);
        const cat = cats.find(c => c.id === catId);
        const canvas = card.querySelector('.cat-sprite');
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        const spriteCanvas = generateCatSprite(cat, 64);
        ctx.drawImage(spriteCanvas, 0, 0, 64, 64);

        card.addEventListener('click', () => openCatModal(cat));
    });
}

async function openCatModal(cat) {
    // Obtener datos completos del gato
    const res = await runQuery(`SELECT * FROM gatos WHERE id = ${cat.id}`);
    const [row] = res.values;
    const [, nombre, color, edad, peso, fecha_llegada, adoptado] = row;

    let adoptanteHtml = '<em>Sin adoptar aún</em>';
    if (adoptado) {
        const adopRes = await runQuery(`
            SELECT d.nombre, d.ciudad, a.fecha
            FROM adopciones a
            JOIN duenos d ON a.dueno_id = d.id
            WHERE a.gato_id = ${cat.id}
            ORDER BY a.fecha DESC LIMIT 1
        `);
        if (adopRes.values.length) {
            const [duenoNombre, ciudad, fecha] = adopRes.values[0];
            adoptanteHtml = `${duenoNombre} (${ciudad}) — ${fecha}`;
        }
    }

    // Sprite grande (256px)
    const bigCanvas = document.createElement('canvas');
    bigCanvas.width = 256;
    bigCanvas.height = 256;
    const ctx = bigCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const bigSpriteCanvas = generateCatSprite(cat, 256);
    ctx.drawImage(bigSpriteCanvas, 0, 0, 256, 256);

    $.catModalContent.innerHTML = `
        <div class="cat-modal-header">
            <h3>${nombre}</h3>
            <button class="modal-close" aria-label="Cerrar"><img src="${getIconDataURL('close', 18)}" alt="Cerrar" aria-hidden="true"></button>
        </div>
        <div class="cat-modal-body">
            <div class="cat-modal-sprite">${bigCanvas.outerHTML}</div>
            <dl class="cat-modal-details">
                <dt>Color</dt><dd>${color}</dd>
                <dt>Edad</dt><dd>${edad} años</dd>
                <dt>Peso</dt><dd>${peso} kg</dd>
                <dt>Llegada</dt><dd>${fecha_llegada}</dd>
                <dt>Estado</dt><dd>${adoptado ? 'Adoptado' : 'En refugio'}</dd>
                <dt>Adoptante</dt><dd>${adoptanteHtml}</dd>
            </dl>
        </div>
    `;

    // Redibujar en el canvas del modal (outerHTML no mantiene el contexto)
    const modalCanvas = $.catModalContent.querySelector('canvas');
    if (modalCanvas) {
        const mctx = modalCanvas.getContext('2d');
        mctx.imageSmoothingEnabled = false;
        const modalSpriteCanvas = generateCatSprite(cat, 256);
        mctx.drawImage(modalSpriteCanvas, 0, 0, 256, 256);
    }

    $.catModal.classList.remove('hidden');
    $.catModal.querySelector('.modal-close').addEventListener('click', closeCatModal);
}

function closeCatModal() {
    $.catModal.classList.add('hidden');
}

// ============================================
// EVENTOS
// ============================================

function bindEvents() {
    // Pestañas de dificultad
    $.difficultyTabs.addEventListener('click', e => {
        const btn = e.target.closest('.diff-tab');
        if (!btn) return;
        currentDifficulty = btn.dataset.diff;
        saveProgress({ currentDifficulty });
        renderDifficultyTabs();
        renderLevelList();
        const next = getNextUnsolved(getLevelsByDifficulty(currentDifficulty));
        selectLevel(next?.id || getLevelsByDifficulty(currentDifficulty)[0].id);
        playClick();
    });

    // Lista de niveles
    $.levelList.addEventListener('click', e => {
        const btn = e.target.closest('.level-item:not(.locked)');
        if (!btn) return;
        selectLevel(parseInt(btn.dataset.level));
        playClick();
    });

    // Botones principales
    $.runBtn.addEventListener('click', runUserQuery);
    $.clearBtn.addEventListener('click', clearEditor);
    $.hintBtn.addEventListener('click', showNextHint);
    $.solutionBtn.addEventListener('click', showSolution);
    $.nextLevelBtn.addEventListener('click', goToNextLevel);

    // Botones de navegación del flujo de aprendizaje
    if ($.lessonNextBtn) {
        $.lessonNextBtn.addEventListener('click', () => {
            nextLearningStep();
            playClick();
        });
    }
    if ($.storyNextBtn) {
        $.storyNextBtn.addEventListener('click', () => {
            nextLearningStep();
            playClick();
        });
    }

    // Atajo Ctrl+Enter para ejecutar
    $.editor.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            runUserQuery();
        }
    });

    // Esquema
    renderSchema();

    // Audio toggles
    $.musicToggle.addEventListener('change', () => {
        setMusicEnabled($.musicToggle.checked);
        $.musicIcon.src = getIconDataURL($.musicToggle.checked ? 'note' : 'note', 18);
        playClick();
    });
    $.sfxToggle.addEventListener('change', () => {
        setSfxEnabled($.sfxToggle.checked);
        $.sfxIcon.src = getIconDataURL($.sfxToggle.checked ? 'speaker-on' : 'speaker-off', 18);
        playClick();
    });

    // Botón activar sonido (visible si autoplay bloqueado)
    $.soundBtn.addEventListener('click', () => {
        onUserInteraction();
        $.soundBtn.classList.add('hidden');
        playClick();
    });

    // Cerrar modal con Escape
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeCatModal();
    });
}

// ============================================
// EXPORTS PARA TESTS
// ============================================

export { currentLevel, currentDifficulty, selectLevel, runUserQuery, validateLevel };

// Arrancar la app cuando el DOM esté listo (type=module ya hace defer)
initApp().catch(err => console.error('Error iniciando app:', err));