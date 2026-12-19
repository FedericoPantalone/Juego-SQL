/**
 * CODE SHELTER - Aplicación principal.
 *
 * Conecta el motor SQL, los niveles, el progreso, la escena pixel art,
 * el editor dentro del monitor, la pantalla de inicio, las opciones globales
 * y la carpeta persistente de tarjetas.
 *
 * @module app
 */

import { initEngine, runQuery, friendlyError } from './engine.js';
import { LEVELS, getLevel, getLevelsByDifficulty, validateLevel } from './levels.js';
import { loadProgress, saveProgress, markSolved, getNextUnsolved, getDifficultyStats } from './progress.js';
import { generateCatSprite, warmupSpriteCache } from './sprites.js';
import {
    initAudio,
    onUserInteraction,
    setMusicEnabled,
    setSfxEnabled,
    setMusicVolume,
    setSfxVolume,
    getAudioPrefs,
    playClick,
    playSuccess,
    playError,
    playHint,
    playUnlock
} from './audio.js';
import { getIconDataURL, injectIcons } from './icons.js';
import {
    initScene,
    setSceneMode,
    startClientEntrance,
    startClientReaction,
    pulseFolder
} from './scene.js';
import {
    initStartScreen,
    startStartScreen,
    pauseStartScreen
} from './start-screen.js';
import {
    saveCard,
    removeCard,
    isCardSaved,
    getCardsByType,
    getCardCounts,
    buildLessonCard,
    buildHintCard,
    buildNoteCard
} from './help-cards.js';

// ============================================
// ESTADO GLOBAL
// ============================================

/** @type {import('./levels.js').Level|null} */
let currentLevel = null;

/** @type {'basico'|'intermedio'|'avanzado'|'experto'} */
let currentDifficulty = 'basico';

/** @type {number} */
let hintIndex = 0;

/** @type {boolean} */
let usedHelp = false;

/** @type {'lesson'|'practice'} */
let learningStep = 'lesson';

/** @type {'editor'|'db'|'hint'|'casos'|'libros'|'gatos'|'progreso'} */
let monitorView = 'editor';

/** @type {'lesson'|'hint'|'note'} */
let currentFolderTab = 'lesson';

/** @type {'gatos'|'duenos'|'adopciones'} */
let currentDbTable = 'gatos';

/** @type {readonly string[]} */
const DB_TABLES = ['gatos', 'duenos', 'adopciones'];

/** @type {readonly string[]} */
const INFO_VIEWS = ['casos', 'libros', 'gatos', 'progreso'];

/** @type {number} */
let toastTimer = 0;

/** @type {boolean} */
let startScreenActive = true;

/** @type {boolean} */
let settingsOpenedFromGame = false;

// ============================================
// ELEMENTOS DEL DOM
// ============================================

/** @type {Record<string, any>} */
const $ = {};

function cacheDom() {
    $.stage = document.getElementById('stage');
    $.sceneCanvas = document.getElementById('scene-canvas');
    $.brandIcon = document.getElementById('brand-icon');
    $.difficultyTabs = document.getElementById('difficulty-tabs');

    $.levelList = document.getElementById('level-list');
    $.schemaPanel = document.getElementById('schema-panel');
    $.schemaContent = document.getElementById('schema-content');
    $.catGallery = document.getElementById('cat-gallery');
    $.catModal = document.getElementById('cat-modal');
    $.catModalContent = document.getElementById('cat-modal-content');

    $.statsBasico = document.getElementById('stats-basico');
    $.statsIntermedio = document.getElementById('stats-intermedio');
    $.statsAvanzado = document.getElementById('stats-avanzado');
    $.statsExperto = document.getElementById('stats-experto');

    $.optionsBtn = document.getElementById('options-btn');
    $.optionsIcon = document.getElementById('options-icon');

    $.startScreen = document.getElementById('start-screen');
    $.startCanvas = document.getElementById('start-canvas');
    $.startPlayBtn = document.getElementById('start-play-btn');
    $.startOptionsBtn = document.getElementById('start-options-btn');
    $.startPlayIcon = document.getElementById('start-play-icon');
    $.startOptionsIcon = document.getElementById('start-options-icon');

    $.settingsModal = document.getElementById('settings-modal');
    $.settingsCloseBtn = document.getElementById('settings-close-btn');
    $.settingsNavItems = document.querySelectorAll('.settings-nav-item');
    $.settingsSections = document.querySelectorAll('.settings-section');
    $.settingsDifficulty = document.getElementById('settings-difficulty');
    $.settingsMusicToggle = document.getElementById('settings-music-toggle');
    $.settingsSfxToggle = document.getElementById('settings-sfx-toggle');
    $.settingsMusicVolume = document.getElementById('settings-music-volume');
    $.settingsSfxVolume = document.getElementById('settings-sfx-volume');
    $.settingsMusicVolumeValue = document.getElementById('settings-music-volume-value');
    $.settingsSfxVolumeValue = document.getElementById('settings-sfx-volume-value');
    $.settingsWideToggle = document.getElementById('settings-wide-toggle');
    $.settingsIconDiff = document.getElementById('settings-icon-diff');
    $.settingsIconSound = document.getElementById('settings-icon-sound');
    $.settingsIconScreen = document.getElementById('settings-icon-screen');

    $.monitorTabs = document.getElementById('monitor-tabs');
    $.monitorInfoCasos = document.getElementById('monitor-info-casos');
    $.monitorInfoLibros = document.getElementById('monitor-info-libros');
    $.monitorInfoGatos = document.getElementById('monitor-info-gatos');
    $.monitorInfoProgreso = document.getElementById('monitor-info-progreso');

    $.folderHotspot = document.getElementById('folder-hotspot');
    $.folderOverlay = document.getElementById('folder-overlay');
    $.folderCards = document.getElementById('folder-cards');
    $.folderEmpty = document.getElementById('folder-empty');
    $.folderTotal = document.getElementById('folder-total');
    $.folderLessonCount = document.getElementById('folder-lesson-count');
    $.folderHintCount = document.getElementById('folder-hint-count');
    $.folderNoteCount = document.getElementById('folder-note-count');
    $.folderTabLesson = document.getElementById('folder-tab-lesson');
    $.folderTabHint = document.getElementById('folder-tab-hint');
    $.folderTabNote = document.getElementById('folder-tab-note');
    $.folderCloseBtn = document.getElementById('folder-close-btn');
    $.folderEmptyTitle = document.getElementById('folder-empty-title');
    $.folderEmptyText = document.getElementById('folder-empty-text');

    $.monitorUi = document.getElementById('monitor-ui');
    $.lessonBox = document.getElementById('lesson-box');
    $.practiceBox = document.getElementById('practice-box');
    $.lessonContent = document.getElementById('lesson-content');
    $.lessonNextBtn = document.getElementById('lesson-next-btn');
    $.lessonFolderBtn = document.getElementById('lesson-folder-btn');

    $.promptText = document.getElementById('prompt-text');
    $.monitorCase = document.getElementById('monitor-case');
    $.editor = document.getElementById('sql-editor');
    $.runBtn = document.getElementById('run-btn');
    $.clearBtn = document.getElementById('clear-btn');
    $.hintBtn = document.getElementById('hint-btn');
    $.solutionBtn = document.getElementById('solution-btn');
    $.viewDbBtn = document.getElementById('view-db-btn');
    $.resultPanel = document.getElementById('result-panel');
    $.resultTable = document.getElementById('result-table');
    $.resultMessage = document.getElementById('result-message');
    $.explanationBox = document.getElementById('explanation-box');
    $.nextLevelBtn = document.getElementById('next-level-btn');

    $.dbViewer = document.getElementById('db-viewer');
    $.dbTabs = document.getElementById('db-tabs');
    $.dbMeta = document.getElementById('db-meta');
    $.dbTableWrap = document.getElementById('db-table-wrap');
    $.dbCloseBtn = document.getElementById('db-close-btn');

    $.runIcon = document.getElementById('run-icon');
    $.clearIcon = document.getElementById('clear-icon');
    $.hintIcon = document.getElementById('hint-icon');
    $.solutionIcon = document.getElementById('solution-icon');
    $.viewDbIcon = document.getElementById('view-db-icon');
    $.nextIcon = document.getElementById('next-icon');

    $.hintCard = document.getElementById('hint-card');
    $.hintCardTitle = document.getElementById('hint-card-title');
    $.hintCardText = document.getElementById('hint-card-text');
    $.hintCardExample = document.getElementById('hint-card-example');
    $.hintCardIndex = document.getElementById('hint-card-index');
    $.hintSavedBadge = document.getElementById('hint-saved-badge');
    $.hintCloseBtn = document.getElementById('hint-close-btn');

    $.toast = document.getElementById('toast');
    $.caseNumber = document.getElementById('case-number');
    $.caseTitle = document.getElementById('case-title');
    $.caseCharacter = document.getElementById('case-character');
    $.caseConcept = document.getElementById('case-concept');
    $.caseProgress = document.getElementById('case-progress');
}

// ============================================
// INICIALIZACIÓN
// ============================================

/** Arranca la aplicación. */
export async function initApp() {
    cacheDom();
    await initEngine();
    await initAudio();

    injectIcons();
    setButtonIcons();

    const progress = loadProgress();
    currentDifficulty = progress.currentDifficulty || 'basico';

    applyWideView(Boolean(progress.wideView));

    if ($.sceneCanvas) initScene($.sceneCanvas);
    if ($.startCanvas) {
        initStartScreen($.startCanvas);
        startStartScreen();
    }

    const cats = await fetchCats();
    warmupSpriteCache(cats);

    renderDifficultyTabs();
    renderLevelList();
    renderStats();
    renderCatGallery(cats);
    renderSettingsDifficulty();
    syncSettingsUi();
    updateFolderCounts();

    const firstLevel = getNextUnsolved(getLevelsByDifficulty(currentDifficulty))
        || getLevelsByDifficulty(currentDifficulty)[0];
    selectLevel(firstLevel?.id || 1);

    bindEvents();

    // El primer clic en cualquier parte desbloquea el audio.
    document.body.addEventListener('click', () => {
        onUserInteraction();
    }, { once: true });
}

function setButtonIcons() {
    if ($.brandIcon) $.brandIcon.src = getIconDataURL('shelter-logo', 24);
    if ($.optionsIcon) $.optionsIcon.src = getIconDataURL('settings', 18);
    if ($.startPlayIcon) $.startPlayIcon.src = getIconDataURL('play', 18);
    if ($.startOptionsIcon) $.startOptionsIcon.src = getIconDataURL('settings', 18);
    if ($.settingsIconDiff) $.settingsIconDiff.src = getIconDataURL('cat', 18);
    if ($.settingsIconSound) $.settingsIconSound.src = getIconDataURL('note', 18);
    if ($.settingsIconScreen) $.settingsIconScreen.src = getIconDataURL('database', 18);
    if ($.runIcon) $.runIcon.src = getIconDataURL('play', 16);
    if ($.clearIcon) $.clearIcon.src = getIconDataURL('trash', 16);
    if ($.hintIcon) $.hintIcon.src = getIconDataURL('bulb', 16);
    if ($.solutionIcon) $.solutionIcon.src = getIconDataURL('eye', 16);
    if ($.viewDbIcon) $.viewDbIcon.src = getIconDataURL('database', 16);
    if ($.nextIcon) $.nextIcon.src = getIconDataURL('arrow-right', 16);
}

/** Obtiene la lista de gatos de la base de datos. */
async function fetchCats() {
    const res = await runQuery('SELECT id, nombre, color, adoptado FROM gatos ORDER BY id');
    return res.values.map(([id, nombre, color, adoptado]) => ({ id, nombre, color, adoptado }));
}

// ============================================
// PANTALLA DE INICIO Y OPCIONES
// ============================================

/**
 * Aplica la preferencia global de vista amplia al layout.
 * @param {boolean} enabled
 */
function applyWideView(enabled) {
    document.body.classList.toggle('wide-view', Boolean(enabled));
}

/** Oculta la pantalla de inicio con un fundido pixel art y empieza el juego. */
function startGameFromStart() {
    if (!startScreenActive || !$.startScreen) return;
    startScreenActive = false;
    onUserInteraction();
    playClick();

    const screen = $.startScreen;
    screen.classList.add('leaving');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
        screen.classList.add('hidden');
        screen.classList.remove('leaving');
        if (!settingsOpenedFromGame) pauseStartScreen();
    }, reduced ? 20 : 440);
}

/** Abre el popup de opciones (con la pantalla de inicio visible de fondo). */
function openSettings() {
    if (!$.settingsModal) return;
    settingsOpenedFromGame = !startScreenActive;
    if (settingsOpenedFromGame && $.startScreen) {
        $.startScreen.classList.remove('hidden', 'leaving');
        startStartScreen();
    }
    syncSettingsUi();
    $.settingsModal.classList.remove('hidden');
    playClick();
    $.settingsCloseBtn?.focus({ preventScroll: true });
}

/** Cierra el popup de opciones y devuelve la pantalla de inicio a su estado. */
function closeSettings() {
    if (!$.settingsModal || $.settingsModal.classList.contains('hidden')) return;
    $.settingsModal.classList.add('hidden');
    if (settingsOpenedFromGame && $.startScreen) {
        $.startScreen.classList.add('hidden');
        $.startScreen.classList.remove('leaving');
        pauseStartScreen();
    }
    settingsOpenedFromGame = false;
    playClick();
}

/**
 * Cambia la sección visible del menú lateral de opciones.
 * @param {'dificultad'|'sonido'|'pantalla'} section
 */
function showSettingsSection(section) {
    $.settingsNavItems.forEach(item => {
        const active = item.dataset.settingsSection === section;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
    });
    $.settingsSections.forEach(panel => {
        panel.classList.toggle('hidden', panel.dataset.settingsPanel !== section);
    });
}

/** Pinta los botones de dificultad dentro del popup de opciones. */
function renderSettingsDifficulty() {
    if (!$.settingsDifficulty) return;
    const difficulties = [
        { id: 'basico', label: 'Básico', icon: 'cat', desc: 'Primeros pasos' },
        { id: 'intermedio', label: 'Intermedio', icon: 'book', desc: 'Filtros y orden' },
        { id: 'avanzado', label: 'Avanzado', icon: 'paw', desc: 'JOIN y grupos' },
        { id: 'experto', label: 'Experto', icon: 'trophy', desc: 'Retos completos' }
    ];

    $.settingsDifficulty.innerHTML = difficulties.map(diff => {
        const active = diff.id === currentDifficulty;
        return `
            <button class="settings-diff-btn ${active ? 'active' : ''}" data-diff="${diff.id}"
                    type="button" aria-pressed="${active}">
                <img src="${getIconDataURL(diff.icon, 20)}" alt="" aria-hidden="true">
                <span class="settings-diff-label">${diff.label}</span>
                <span class="settings-diff-desc">${diff.desc}</span>
            </button>
        `;
    }).join('');
}

/** Sincroniza los controles del popup de opciones con las preferencias globales. */
function syncSettingsUi() {
    if (!$.settingsModal) return;
    const progress = loadProgress();
    const audio = getAudioPrefs();
    const musicPct = Math.round(audio.musicVolume * 100);
    const sfxPct = Math.round(audio.sfxVolume * 100);

    if ($.settingsMusicToggle) {
        $.settingsMusicToggle.textContent = audio.musicEnabled ? 'Activada' : 'Silenciada';
        $.settingsMusicToggle.setAttribute('aria-pressed', String(audio.musicEnabled));
    }
    if ($.settingsSfxToggle) {
        $.settingsSfxToggle.textContent = audio.soundEnabled ? 'Activados' : 'Silenciados';
        $.settingsSfxToggle.setAttribute('aria-pressed', String(audio.soundEnabled));
    }
    if ($.settingsMusicVolume) $.settingsMusicVolume.value = String(musicPct);
    if ($.settingsSfxVolume) $.settingsSfxVolume.value = String(sfxPct);
    if ($.settingsMusicVolumeValue) $.settingsMusicVolumeValue.textContent = `${musicPct}%`;
    if ($.settingsSfxVolumeValue) $.settingsSfxVolumeValue.textContent = `${sfxPct}%`;
    if ($.settingsWideToggle) {
        $.settingsWideToggle.textContent = `Vista amplia: ${progress.wideView ? 'Sí' : 'No'}`;
        $.settingsWideToggle.setAttribute('aria-pressed', String(Boolean(progress.wideView)));
    }
    renderSettingsDifficulty();
}

/**
 * Cambia la dificultad activa y guarda la preferencia global.
 * @param {'basico'|'intermedio'|'avanzado'|'experto'} difficulty
 */
function changeDifficulty(difficulty) {
    if (!['basico', 'intermedio', 'avanzado', 'experto'].includes(difficulty)) return;
    currentDifficulty = difficulty;
    saveProgress({ currentDifficulty });
    renderDifficultyTabs();
    renderLevelList();
    renderSettingsDifficulty();

    const levels = getLevelsByDifficulty(currentDifficulty);
    const next = getNextUnsolved(levels);
    selectLevel(next?.id || levels[0].id);
}

// ============================================
// FLUJO DE APRENDIZAJE
// ============================================

/**
 * Selecciona un caso y comienza por la lección.
 * @param {number} levelId
 */
function selectLevel(levelId) {
    const level = getLevel(levelId);
    if (!level) return;

    currentLevel = level;
    hintIndex = 0;
    usedHelp = false;
    learningStep = 'lesson';

    renderLevelList();
    renderCaseHeader();
    updateFolderCounts();

    setSceneMode('story');
    startClientEntrance(level.character, {
        story: level.story,
        task: level.task
    });

    $.editor.value = '';
    hideResult();

    showLearningStep('lesson');
}

/**
 * Muestra una vista dentro de la pantalla del monitor.
 * En el paso de lección solo se abre el monitor si hay una vista interna
 * (BD o pista); al volver al editor se oculta.
 * @param {'editor'|'db'|'hint'|'casos'|'libros'|'gatos'|'progreso'} view
 */
function showMonitorView(view) {
    const views = {
        editor: $.practiceBox,
        db: $.dbViewer,
        hint: $.hintCard,
        casos: $.monitorInfoCasos,
        libros: $.monitorInfoLibros,
        gatos: $.monitorInfoGatos,
        progreso: $.monitorInfoProgreso
    };
    const next = Object.prototype.hasOwnProperty.call(views, view) ? view : 'editor';
    monitorView = next;

    const isInfo = INFO_VIEWS.includes(next);
    const showMonitor = next !== 'editor' || learningStep === 'practice';
    for (const [name, element] of Object.entries(views)) {
        if (!element) continue;
        element.classList.toggle('hidden', !(showMonitor && name === next));
    }
    $.monitorUi?.classList.toggle('hidden', !showMonitor);

    const tabsVisible = showMonitor && (next === 'editor' || isInfo);
    $.monitorTabs?.classList.toggle('hidden', !tabsVisible);
    $.monitorTabs?.querySelectorAll('.monitor-tab').forEach(tab => {
        const active = tab.dataset.monitorView === next;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
    });

    $.lessonBox?.classList.toggle('hidden', learningStep !== 'lesson' || showMonitor);
}

/**
 * Abre el cuaderno de tarjetas (objeto físico en la escena, fuera del monitor).
 * @param {'lesson'|'hint'|'note'} tab
 */
function openFolder(tab = 'lesson') {
    currentFolderTab = tab === 'hint' || tab === 'note' ? tab : 'lesson';
    renderFolder();
    $.folderOverlay?.classList.remove('hidden');
    $.folderCloseBtn?.focus({ preventScroll: true });
    playClick();
}

/** Cierra el cuaderno de tarjetas. */
function closeFolder(playSound = true) {
    $.folderOverlay?.classList.add('hidden');
    if (playSound) playClick();
}

/**
 * Muestra el paso de aprendizaje actual.
 * @param {'lesson'|'practice'} step
 */
function showLearningStep(step) {
    learningStep = step;

    $.stage?.classList.toggle('practice', step === 'practice');
    $.stage?.classList.toggle('lesson-mode', step === 'lesson');

    $.lessonBox?.classList.toggle('hidden', step !== 'lesson');
    if (step === 'lesson') {
        setSceneMode('story');
    } else {
        setSceneMode('practice');
    }

    showMonitorView('editor');
    renderCurrentStep();

    if (step === 'practice' && window.matchMedia('(min-width: 721px)').matches) {
        window.setTimeout(() => $.editor?.focus({ preventScroll: true }), 80);
    }
}

/** Renderiza el contenido del paso actual. */
function renderCurrentStep() {
    if (!currentLevel) return;

    if (learningStep === 'lesson') {
        const card = ensureLessonCardSaved();
        renderLessonCard(card);
    } else if (learningStep === 'practice') {
        $.promptText.innerHTML = formatRich(currentLevel.task);
        $.monitorCase.textContent = `CASO ${currentLevel.id}`;
    }

    renderCaseHeader();
}

/**
 * Guarda la tarjeta de lección del caso actual si todavía no existe.
 * @returns {import('./help-cards.js').HelpCard}
 */
function ensureLessonCardSaved() {
    const card = buildLessonCard(currentLevel);
    const existed = isCardSaved(card.id);
    saveCard(card);
    updateFolderCounts();

    if (!existed) {
        pulseFolder();
        showToast('Tarjeta de lección guardada en tu cuaderno', 'gold');
        playUnlock();
    }

    return card;
}

/**
 * Pinta la tarjeta de lección con explicación y ejemplo.
 * @param {import('./help-cards.js').HelpCard} card
 */
function renderLessonCard(card) {
    $.lessonContent.innerHTML = `
        <p>${formatRich(card.explanation)}</p>
        <div class="lesson-example">
            <span class="example-label">Ejemplo</span>
            <code>${escapeHtml(card.example)}</code>
        </div>
    `;
}

/** Avanza al siguiente paso del flujo: Lección -> Práctica. */
function nextLearningStep() {
    if (learningStep === 'lesson') {
        showLearningStep('practice');
        playClick();
    }
}

// ============================================
// FORMATO DE TEXTO
// ============================================

/** Escapa HTML. */
function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}

/**
 * Convierte el markdown mínimo de los niveles a HTML seguro.
 * @param {string} value
 * @returns {string}
 */
function formatRich(value) {
    return escapeHtml(value)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\n/g, '<br>');
}

// ============================================
// RENDERIZADO GENERAL
// ============================================

function renderDifficultyTabs() {
    const difficulties = [
        { id: 'basico', label: 'Básico', icon: 'cat' },
        { id: 'intermedio', label: 'Intermedio', icon: 'book' },
        { id: 'avanzado', label: 'Avanzado', icon: 'paw' },
        { id: 'experto', label: 'Experto', icon: 'trophy' }
    ];

    $.difficultyTabs.innerHTML = difficulties.map(diff => `
        <button class="diff-tab ${diff.id === currentDifficulty ? 'active' : ''}"
                data-diff="${diff.id}" role="tab"
                aria-selected="${diff.id === currentDifficulty ? 'true' : 'false'}"
                type="button">
            <img class="diff-icon" src="${getIconDataURL(diff.icon, 18)}" alt="" aria-hidden="true">
            ${diff.label}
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

        const badges = [
            solved ? `<span class="level-badge" title="Resuelto"><img src="${getIconDataURL('check', 13)}" alt="Resuelto"></span>` : '',
            withHelp ? `<span class="level-badge help" title="Con ayuda"><img src="${getIconDataURL('bulb', 13)}" alt="Con ayuda"></span>` : '',
            locked ? `<span class="level-lock" title="Bloqueado"><img src="${getIconDataURL('lock', 13)}" alt="Bloqueado"></span>` : ''
        ].join('');

        return `
            <button class="level-item ${solved ? 'solved' : ''} ${withHelp ? 'with-help' : ''} ${isCurrent ? 'current' : ''} ${locked ? 'locked' : ''}"
                    data-level="${lvl.id}" ${locked ? 'disabled' : ''}
                    aria-current="${isCurrent ? 'step' : 'false'}">
                <span class="level-num">Caso ${lvl.id}</span>
                <span class="level-title">${escapeHtml(lvl.title)}</span>
                <span class="level-badges">${badges}</span>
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

function renderCaseHeader() {
    if (!currentLevel) return;

    $.caseNumber.textContent = `Caso ${currentLevel.id}`;
    $.caseTitle.textContent = currentLevel.title;
    $.caseCharacter.textContent = currentLevel.character;
    $.caseConcept.textContent = currentLevel.concept;
    $.monitorCase.textContent = `CASO ${currentLevel.id}`;

    const progress = loadProgress();
    const levels = getLevelsByDifficulty(currentDifficulty);
    $.caseProgress.innerHTML = levels.map(lvl => {
        const solved = progress.solved.includes(lvl.id);
        const current = currentLevel.id === lvl.id;
        const locked = lvl.id > 1 && !progress.solved.includes(lvl.id - 1);
        const state = solved ? 'done' : (current ? 'current' : (locked ? 'locked' : ''));
        return `<span class="progress-pip ${state}" title="Caso ${lvl.id}"></span>`;
    }).join('');

    document.title = `Caso ${currentLevel.id}: ${currentLevel.title} · CODE SHELTER`;
}

function getColorSwatch(color) {
    const map = {
        negro: '#2d2d2d',
        naranja: '#f07a1a',
        blanco: '#f0f0f0',
        gris: '#7a7a7a',
        atigrado: '#5d4037'
    };
    return map[color] || '#888';
}

// ============================================
// RESULTADOS DEL EDITOR
// ============================================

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
    $.resultTable.innerHTML = '';
}

/**
 * Construye el HTML de una tabla de resultados.
 * @param {string[]} columns
 * @param {any[][]} values
 * @returns {string}
 */
function buildTableHtml(columns, values) {
    const thead = `<thead><tr>${columns.map(col => `<th>${escapeHtml(col)}</th>`).join('')}</tr></thead>`;
    const tbody = `<tbody>${values.map(row => `<tr>${row.map(value => `<td>${escapeHtml(value === null ? 'NULL' : value)}</td>`).join('')}</tr>`).join('')}</tbody>`;
    return `<table>${thead}${tbody}</table>`;
}

function renderResultTable(columns, values) {
    if (!columns.length || !values.length) {
        $.resultTable.innerHTML = '<p class="empty-result">(sin resultados)</p>';
        return;
    }

    $.resultTable.innerHTML = buildTableHtml(columns, values);
}

// ============================================
// LÓGICA DE CASOS
// ============================================

/** Ejecuta la consulta del usuario y valida el caso. */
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
        showResult('<strong>¡Caso resuelto!</strong> La consulta coincide con la esperada.', true);
        $.explanationBox.classList.remove('hidden');
        $.explanationBox.innerHTML = `
            <h4>Qué has aprendido: ${escapeHtml(currentLevel.concept)}</h4>
            <p>${formatRich(currentLevel.explanation)}</p>
        `;
        $.nextLevelBtn.classList.remove('hidden');

        startClientReaction();
        setSceneMode('success');

        markSolved(currentLevel.id, usedHelp);

        // "Mis apuntes": una nota breve por cada función de caso resuelto.
        const note = buildNoteCard(currentLevel);
        const noteExisted = isCardSaved(note.id);
        saveCard(note);
        if (!noteExisted) {
            pulseFolder();
            showToast('Función anotada en Mis apuntes', 'gold');
        }

        renderLevelList();
        renderStats();
        renderCaseHeader();
        updateFolderCounts();
        playSuccess();
    } else {
        showResult(`<strong>No coincide.</strong> ${escapeHtml(validation.diff || 'Revisa la consulta e inténtalo de nuevo.')}`, false);
        $.explanationBox.classList.add('hidden');
        $.nextLevelBtn.classList.add('hidden');
        playError();
    }
}

/** Pasa al siguiente caso de la dificultad actual. */
function goToNextLevel() {
    const levels = getLevelsByDifficulty(currentDifficulty);
    const index = levels.findIndex(level => level.id === currentLevel?.id);

    if (index >= 0 && index + 1 < levels.length) {
        selectLevel(levels[index + 1].id);
        playClick();
    } else {
        showToast('Completaste esta dificultad. Elige otra pestaña para seguir.', 'gold');
    }
}

/** Muestra la siguiente pista del caso. */
function showNextHint() {
    if (!currentLevel) return;

    if (hintIndex >= currentLevel.hints.length) {
        showToast('No hay más pistas para este caso.', 'rose');
        playClick();
        return;
    }

    usedHelp = true;
    const hintNumber = hintIndex + 1;
    const hint = currentLevel.hints[hintIndex];
    hintIndex++;

    const card = buildHintCard(currentLevel, hintNumber, hint);
    saveCard(card);
    updateFolderCounts();
    pulseFolder();
    showHintCard(card, hintNumber);
    playHint();
}

/**
 * Muestra una tarjeta de pista dentro de la pantalla del juego.
 * @param {import('./help-cards.js').HelpCard} card
 * @param {number} hintNumber
 */
function showHintCard(card, hintNumber) {
    $.hintCardTitle.textContent = card.title;
    $.hintCardText.innerHTML = formatRich(card.explanation);
    $.hintCardExample.textContent = card.example || '(sin ejemplo)';
    $.hintCardIndex.textContent = `Pista ${hintNumber}/${currentLevel.hints.length}`;
    $.hintSavedBadge.textContent = isCardSaved(card.id)
        ? 'Guardada en el cuaderno'
        : 'Sin guardar';
    showMonitorView('hint');
    $.hintCloseBtn.focus({ preventScroll: true });
}

function hideHintCard() {
    if (monitorView === 'hint') showMonitorView('editor');
}

/** Muestra la solución completa en el editor. */
function showSolution() {
    if (!currentLevel) return;

    usedHelp = true;
    $.editor.value = currentLevel.solution;
    showResult(`<strong>Solución:</strong><br><code>${escapeHtml(currentLevel.solution)}</code>`, false);
    $.resultTable.innerHTML = '';
    playHint();
    $.editor.focus({ preventScroll: true });
}

/** Limpia el editor y los resultados. */
function clearEditor() {
    $.editor.value = '';
    hideResult();
    $.editor.focus();
    playClick();
}

// ============================================
// CARPETA DE TARJETAS
// ============================================

function updateFolderCounts() {
    const counts = getCardCounts();
    const cards = counts.lesson + counts.hint;
    const parts = [];

    $.folderLessonCount.textContent = String(counts.lesson);
    $.folderHintCount.textContent = String(counts.hint);
    $.folderNoteCount.textContent = String(counts.note);

    if (cards > 0) parts.push(`${cards} ${cards === 1 ? 'tarjeta' : 'tarjetas'}`);
    if (counts.note > 0) parts.push(`${counts.note} ${counts.note === 1 ? 'apunte' : 'apuntes'}`);
    $.folderTotal.textContent = parts.length ? parts.join(' · ') : '0 tarjetas';
}

/** Textos del estado vacío según la pestaña de la carpeta. */
const FOLDER_EMPTY_COPY = {
    lesson: {
        title: 'Todavía no hay tarjetas aquí.',
        text: 'Abre una lección o pide una pista para guardarlas.'
    },
    hint: {
        title: 'Todavía no hay pistas guardadas.',
        text: 'Pide una pista durante un caso y se guardará aquí.'
    },
    note: {
        title: 'Todavía no hay apuntes.',
        text: 'Resuelve un caso para anotar aquí su función.'
    }
};

/** Pinta las tarjetas de la pestaña activa. */
function renderFolder() {
    updateFolderCounts();

    const tabs = [
        { id: 'lesson', button: $.folderTabLesson },
        { id: 'hint', button: $.folderTabHint },
        { id: 'note', button: $.folderTabNote }
    ];
    for (const tab of tabs) {
        const active = currentFolderTab === tab.id;
        tab.button.classList.toggle('active', active);
        tab.button.setAttribute('aria-selected', String(active));
    }

    const cards = getCardsByType(currentFolderTab);
    $.folderCards.innerHTML = '';
    $.folderCards.classList.toggle('notes-mode', currentFolderTab === 'note');

    if (!cards.length) {
        const copy = FOLDER_EMPTY_COPY[currentFolderTab];
        $.folderCards.classList.add('hidden');
        $.folderEmpty.classList.remove('hidden');
        $.folderEmptyTitle.textContent = copy.title;
        $.folderEmptyText.textContent = copy.text;
        return;
    }

    $.folderCards.classList.remove('hidden');
    $.folderEmpty.classList.add('hidden');

    if (currentFolderTab === 'note') {
        $.folderCards.innerHTML = `
            <ul class="notes-list">
                ${cards.map(card => `
                    <li class="note-item" data-note-id="${escapeHtml(card.id)}">
                        <span class="note-check" aria-hidden="true"><img src="${getIconDataURL('check', 12)}" alt=""></span>
                        <div class="note-body">
                            <strong class="note-term">${escapeHtml(card.title)}</strong>
                            <span class="note-summary">${escapeHtml(card.explanation)}</span>
                        </div>
                        <span class="note-case">Caso ${card.levelId}</span>
                    </li>
                `).join('')}
            </ul>
        `;
        return;
    }

    $.folderCards.innerHTML = cards.map(card => `
        <article class="help-card ${card.type}" data-card-id="${escapeHtml(card.id)}">
            <div class="help-card-header">
                <span class="help-card-type">${card.type === 'lesson' ? 'Lección' : 'Pista'}</span>
                <button class="card-delete" type="button" data-delete-card="${escapeHtml(card.id)}"
                        aria-label="Eliminar tarjeta" title="Eliminar tarjeta">×</button>
            </div>
            <h4>${escapeHtml(card.title)}</h4>
            <p>${formatRich(card.explanation)}</p>
            <div class="card-example">
                <span class="example-label">Ejemplo</span>
                <code>${escapeHtml(card.example)}</code>
            </div>
            <footer class="help-card-footer">
                <span>Caso ${card.levelId}</span>
                <span>${formatCardDate(card.createdAt)}</span>
            </footer>
        </article>
    `).join('');
}

/**
 * Fecha corta para las tarjetas.
 * @param {string} iso
 * @returns {string}
 */
function formatCardDate(iso) {
    try {
        return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
    } catch {
        return '';
    }
}

/** Elimina una tarjeta de la carpeta. */
function deleteCard(cardId) {
    removeCard(cardId);
    renderFolder();
    updateFolderCounts();
    showToast('Tarjeta eliminada del cuaderno.', 'rose');
    playClick();
}

// ============================================
// VISOR DE BASE DE DATOS
// ============================================

/**
 * Abre el visor con todas las filas de una tabla.
 * @param {'gatos'|'duenos'|'adopciones'} [table]
 */
async function openDbViewer(table = currentDbTable) {
    const safeTable = DB_TABLES.includes(table) ? table : 'gatos';
    currentDbTable = safeTable;
    updateDbTabs();
    showMonitorView('db');
    playClick();
    await renderDbViewerTable(safeTable);
}

/** Cierra el visor de la base de datos y vuelve al editor. */
function closeDbViewer(playSound = true) {
    if (monitorView !== 'db') return;
    showMonitorView('editor');
    if (playSound) playClick();
}

/** Marca la pestaña activa del visor. */
function updateDbTabs() {
    $.dbTabs.querySelectorAll('.db-tab').forEach(tab => {
        const active = tab.dataset.dbTable === currentDbTable;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
    });
}

/**
 * Carga y pinta todas las filas de una tabla en el visor.
 * @param {string} table
 */
async function renderDbViewerTable(table) {
    const res = await runQuery(`SELECT * FROM ${table}`);
    if (res.error) {
        $.dbMeta.textContent = 'Error';
        $.dbTableWrap.innerHTML = `<p class="empty-result">${escapeHtml(friendlyError(res.error))}</p>`;
        return;
    }

    const rows = res.values.length;
    $.dbMeta.textContent = `${table} · ${rows} ${rows === 1 ? 'fila' : 'filas'} · ${res.columns.length} columnas`;
    $.dbTableWrap.innerHTML = rows
        ? buildTableHtml(res.columns, res.values)
        : '<p class="empty-result">(sin resultados)</p>';
    $.dbTableWrap.scrollTop = 0;
}

// ============================================
// TOAST
// ============================================

/**
 * Muestra un aviso breve dentro de la escena.
 * @param {string} message
 * @param {''|'rose'|'gold'} tone
 */
function showToast(message, tone = '') {
    if (!$.toast) return;

    window.clearTimeout(toastTimer);
    $.toast.textContent = message;
    $.toast.classList.remove('hidden', 'rose', 'gold');
    if (tone) $.toast.classList.add(tone);
    $.toast.classList.remove('hidden');

    toastTimer = window.setTimeout(() => {
        $.toast.classList.add('hidden');
    }, 2600);
}

// ============================================
// ESQUEMA Y DATOS
// ============================================

function renderSchema() {
    $.schemaContent.innerHTML = `
        <div class="schema-tabs">
            <button class="schema-tab active" data-table="gatos" type="button"><img src="${getIconDataURL('cat', 14)}" alt="" aria-hidden="true"> Gatos</button>
            <button class="schema-tab" data-table="duenos" type="button"><img src="${getIconDataURL('home', 14)}" alt="" aria-hidden="true"> Dueños</button>
            <button class="schema-tab" data-table="adopciones" type="button"><img src="${getIconDataURL('database', 14)}" alt="" aria-hidden="true"> Adopciones</button>
        </div>
        <div id="schema-table-content"></div>
    `;

    $.schemaContent.querySelectorAll('.schema-tab').forEach(button => {
        button.addEventListener('click', () => {
            $.schemaContent.querySelectorAll('.schema-tab').forEach(tab => tab.classList.remove('active'));
            button.classList.add('active');
            renderSchemaTable(button.dataset.table);
        });
    });

    renderSchemaTable('gatos');
}

async function renderSchemaTable(table) {
    const container = document.getElementById('schema-table-content');
    if (!container) return;

    const res = await runQuery(`PRAGMA table_info(${table})`);
    const columns = res.values.map(row => ({ name: row[1], type: row[2] }));

    let html = `<h5>Tabla: <code>${escapeHtml(table)}</code></h5>
        <table class="schema-table"><thead><tr><th>Columna</th><th>Tipo</th></tr></thead><tbody>`;
    for (const column of columns) {
        html += `<tr><td><code>${escapeHtml(column.name)}</code></td><td>${escapeHtml(column.type)}</td></tr>`;
    }
    html += '</tbody></table>';
    html += `<button class="view-data-btn" data-table="${table}" type="button"><img src="${getIconDataURL('eye', 12)}" alt="" aria-hidden="true"> Ver datos (LIMIT 5)</button>`;
    container.innerHTML = html;

    container.querySelector('.view-data-btn').addEventListener('click', async () => {
        const data = await runQuery(`SELECT * FROM ${table} LIMIT 5`);
        renderDataPreview(table, data.columns, data.values);
    });
}

function renderDataPreview(table, columns, values) {
    const container = document.getElementById('schema-table-content');
    if (!container) return;

    const thead = `<thead><tr>${columns.map(col => `<th>${escapeHtml(col)}</th>`).join('')}</tr></thead>`;
    const tbody = `<tbody>${values.map(row => `<tr>${row.map(value => `<td>${escapeHtml(value === null ? 'NULL' : value)}</td>`).join('')}</tr>`).join('')}</tbody>`;

    container.innerHTML = `
        <h5>Datos de <code>${escapeHtml(table)}</code> (primeras 5 filas)</h5>
        <table class="data-preview">${thead}${tbody}</table>
        <button class="back-schema-btn" type="button"><img src="${getIconDataURL('arrow-right', 12)}" alt="" aria-hidden="true" style="transform: rotate(180deg);"> Volver al esquema</button>
    `;
    container.querySelector('.back-schema-btn').addEventListener('click', renderSchema);
}

// ============================================
// GALERÍA Y FICHAS DE GATOS
// ============================================

function renderCatGallery(cats) {
    $.catGallery.innerHTML = cats.map(cat => `
        <div class="cat-card" data-cat-id="${cat.id}" role="listitem" tabindex="0">
            <canvas class="cat-sprite" width="64" height="64"></canvas>
            <div class="cat-info">
                <span class="cat-name">${escapeHtml(cat.nombre)}</span>
                <span class="cat-color" style="background:${getColorSwatch(cat.color)}" title="${escapeHtml(cat.color)}"></span>
            </div>
            ${cat.adoptado ? `<span class="cat-adopted" title="Adoptado"><img src="${getIconDataURL('home', 13)}" alt="Adoptado"></span>` : ''}
        </div>
    `).join('');

    $.catGallery.querySelectorAll('.cat-card').forEach(card => {
        const catId = Number.parseInt(card.dataset.catId, 10);
        const cat = cats.find(item => item.id === catId);
        const canvas = card.querySelector('.cat-sprite');
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(generateCatSprite(cat, 64), 0, 0, 64, 64);

        const open = () => openCatModal(cat);
        card.addEventListener('click', open);
        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                open();
            }
        });
    });
}

async function openCatModal(cat) {
    const res = await runQuery(`SELECT * FROM gatos WHERE id = ${cat.id}`);
    const [row] = res.values;
    const [, nombre, color, edad, peso, fechaLlegada, adoptado] = row;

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
            adoptanteHtml = `${escapeHtml(duenoNombre)} (${escapeHtml(ciudad)}) — ${escapeHtml(fecha)}`;
        }
    }

    const bigCanvas = document.createElement('canvas');
    bigCanvas.width = 256;
    bigCanvas.height = 256;
    const ctx = bigCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(generateCatSprite(cat, 256), 0, 0, 256, 256);

    $.catModalContent.innerHTML = `
        <div class="cat-modal-header">
            <h3 id="cat-modal-title">${escapeHtml(nombre)}</h3>
            <button class="modal-close" type="button" aria-label="Cerrar"><img src="${getIconDataURL('close', 16)}" alt="Cerrar"></button>
        </div>
        <div class="cat-modal-body">
            <div class="cat-modal-sprite">${bigCanvas.outerHTML}</div>
            <dl class="cat-modal-details">
                <dt>Color</dt><dd>${escapeHtml(color)}</dd>
                <dt>Edad</dt><dd>${escapeHtml(edad)} años</dd>
                <dt>Peso</dt><dd>${escapeHtml(peso)} kg</dd>
                <dt>Llegada</dt><dd>${escapeHtml(fechaLlegada)}</dd>
                <dt>Estado</dt><dd>${adoptado ? 'Adoptado' : 'En refugio'}</dd>
                <dt>Adoptante</dt><dd>${adoptanteHtml}</dd>
            </dl>
        </div>
    `;

    const modalCanvas = $.catModalContent.querySelector('canvas');
    if (modalCanvas) {
        const mctx = modalCanvas.getContext('2d');
        mctx.imageSmoothingEnabled = false;
        mctx.drawImage(generateCatSprite(cat, 256), 0, 0, 256, 256);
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
    $.difficultyTabs.addEventListener('click', event => {
        const button = event.target.closest('.diff-tab');
        if (!button) return;
        changeDifficulty(button.dataset.diff);
        playClick();
    });

    $.levelList.addEventListener('click', event => {
        const button = event.target.closest('.level-item:not(.locked)');
        if (!button) return;
        selectLevel(Number.parseInt(button.dataset.level, 10));
        playClick();
    });

    $.monitorTabs?.addEventListener('click', event => {
        const tab = event.target.closest('.monitor-tab');
        if (!tab) return;
        const view = tab.dataset.monitorView;
        if (view === 'editor') {
            showMonitorView('editor');
        } else if (INFO_VIEWS.includes(view)) {
            if (view === 'casos') renderLevelList();
            else if (view === 'progreso') renderStats();
            showMonitorView(view);
        } else {
            return;
        }
        playClick();
    });

    $.optionsBtn?.addEventListener('click', openSettings);
    $.startPlayBtn?.addEventListener('click', startGameFromStart);
    $.startOptionsBtn?.addEventListener('click', openSettings);
    $.settingsCloseBtn?.addEventListener('click', closeSettings);
    $.settingsModal?.addEventListener('click', event => {
        if (event.target === $.settingsModal) closeSettings();
    });
    $.settingsNavItems?.forEach(item => {
        item.addEventListener('click', () => {
            showSettingsSection(item.dataset.settingsSection);
            playClick();
        });
    });
    $.settingsDifficulty?.addEventListener('click', event => {
        const button = event.target.closest('.settings-diff-btn');
        if (!button) return;
        changeDifficulty(button.dataset.diff);
        syncSettingsUi();
        playClick();
    });
    $.settingsMusicToggle?.addEventListener('click', () => {
        const next = !getAudioPrefs().musicEnabled;
        setMusicEnabled(next);
        syncSettingsUi();
        playClick();
    });
    $.settingsSfxToggle?.addEventListener('click', () => {
        const next = !getAudioPrefs().soundEnabled;
        playClick();
        setSfxEnabled(next);
        syncSettingsUi();
    });
    $.settingsMusicVolume?.addEventListener('input', () => {
        const pct = Number($.settingsMusicVolume.value);
        setMusicVolume(pct / 100);
        if ($.settingsMusicVolumeValue) $.settingsMusicVolumeValue.textContent = `${pct}%`;
    });
    $.settingsSfxVolume?.addEventListener('input', () => {
        const pct = Number($.settingsSfxVolume.value);
        setSfxVolume(pct / 100);
        if ($.settingsSfxVolumeValue) $.settingsSfxVolumeValue.textContent = `${pct}%`;
    });
    $.settingsWideToggle?.addEventListener('click', () => {
        const next = !loadProgress().wideView;
        saveProgress({ wideView: next });
        applyWideView(next);
        syncSettingsUi();
        playClick();
    });

    $.runBtn.addEventListener('click', runUserQuery);
    $.clearBtn.addEventListener('click', clearEditor);
    $.hintBtn.addEventListener('click', showNextHint);
    $.solutionBtn.addEventListener('click', showSolution);
    $.viewDbBtn.addEventListener('click', () => openDbViewer());
    $.nextLevelBtn.addEventListener('click', goToNextLevel);

    $.lessonNextBtn.addEventListener('click', nextLearningStep);
    $.lessonFolderBtn.addEventListener('click', () => openFolder('lesson'));

    $.folderHotspot.addEventListener('click', event => {
        event.stopPropagation();
        openFolder('lesson');
    });
    $.folderTabLesson.addEventListener('click', () => {
        currentFolderTab = 'lesson';
        renderFolder();
        playClick();
    });
    $.folderTabHint.addEventListener('click', () => {
        currentFolderTab = 'hint';
        renderFolder();
        playClick();
    });
    $.folderTabNote.addEventListener('click', () => {
        currentFolderTab = 'note';
        renderFolder();
        playClick();
    });
    $.folderCloseBtn.addEventListener('click', () => closeFolder());

    $.dbCloseBtn.addEventListener('click', () => closeDbViewer());
    $.dbViewer.addEventListener('click', event => {
        if (event.target === $.dbViewer) closeDbViewer();
    });
    $.dbTabs.addEventListener('click', event => {
        const tab = event.target.closest('.db-tab');
        if (!tab) return;
        const table = tab.dataset.dbTable;
        if (!DB_TABLES.includes(table) || table === currentDbTable) return;
        currentDbTable = table;
        updateDbTabs();
        renderDbViewerTable(table);
        playClick();
    });
    $.folderOverlay.addEventListener('click', event => {
        if (event.target === $.folderOverlay) closeFolder();
    });

    // Cerrar cuaderno al clicar fuera de la ventana (en el stage)
    $.stage.addEventListener('click', event => {
        if (!$.folderOverlay.classList.contains('hidden')) {
            const folderWindow = $.folderOverlay.querySelector('.folder-window');
            if (folderWindow && !folderWindow.contains(event.target)) {
                closeFolder();
            }
        }
    });

    $.folderCards.addEventListener('click', event => {
        const deleteButton = event.target.closest('[data-delete-card]');
        if (!deleteButton) return;
        deleteCard(deleteButton.dataset.deleteCard);
    });

    $.hintCloseBtn.addEventListener('click', () => {
        hideHintCard();
        playClick();
    });

    $.editor.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            runUserQuery();
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        if ($.settingsModal && !$.settingsModal.classList.contains('hidden')) {
            closeSettings();
            return;
        }
        if (!$.folderOverlay?.classList.contains('hidden')) {
            closeFolder(false);
            return;
        }
        if (monitorView === 'hint') {
            hideHintCard();
            return;
        }
        if (monitorView === 'db') {
            closeDbViewer(false);
            return;
        }
        if (INFO_VIEWS.includes(monitorView)) {
            showMonitorView('editor');
            return;
        }
        if (!$.catModal.classList.contains('hidden')) closeCatModal();
    });

    renderSchema();
}

// ============================================
// EXPORTS PARA TESTS
// ============================================

export { currentLevel, currentDifficulty, selectLevel, runUserQuery, validateLevel };

// Arrancar cuando el DOM esté listo (type=module ya hace defer)
initApp().catch(err => console.error('Error iniciando app:', err));
