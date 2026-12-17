/**
 * Escena pixel art del mostrador del refugio.
 * Cámara con 3 estados: story (mostrador), practice (computadora), success.
 * Clientes entran/salen con burbujas de diálogo.
 * Todo dibujado por código (Canvas), sin assets externos.
 * @module scene
 */

import { playClientEnter, playClientExit } from './audio.js';

// ============================================
// PALETA DE COLORES DE LA ESCENA
// ============================================

/** @type {Record<string, string>} */
const SCENE_COLORS = {
    // Muebles
    counterWood: '#8B5A2B',
    counterDark: '#6B4226',
    counterLight: '#A06A3D',
    counterTop: '#7B3F1E',

    // Computadora
    monitorFrame: '#2D2A26',
    monitorScreen: '#1A1A2E',
    monitorGlow: '#2E4A6E',
    keyboardBase: '#2D2A26',
    keyLight: '#E8E8E8',
    keyDark: '#4A4A4A',
    cursorColor: '#00FF88',

    // Pared y suelo
    wallColor: '#E8DCC8',
    wallShadow: '#D4C4A8',
    floorColor: '#C8B8A0',
    floorTile: '#B8A890',

    // Decoración
    plantPot: '#8B5A2B',
    plantLeaf: '#2D5A2D',
    plantLeafLight: '#3D7A3D',
    signBoard: '#F5E6C8',
    signText: '#2D2A26',
    catBed: '#D4A574',
    catBedDark: '#C49564',

    // Cliente genérico
    skinTone: '#FFDBAA',
    shirtColors: ['#C0392B', '#2980B9', '#27AE60', '#8E44AD', '#E67E22'],
    pantsColor: '#2C3E50',
    hairColors: ['#2C1810', '#8B4513', '#D4A574', '#2C2C2C'],

    // UI
    bubbleBg: '#FFFFFF',
    bubbleBorder: '#2D2A26',
    bubbleTail: '#FFFFFF',
    textColor: '#2D2A26',
    textDim: '#6B6B6B',

    // Efectos
    highlight: '#FFE066',
    successGlow: '#27AE60',
    shadow: 'rgba(45, 42, 38, 0.3)',
};

// ============================================
// DATOS DE CLIENTES POR PERSONAJE
// ============================================

/** @type {Record<string, { name: string, shirt: number, hair: number }>} */
const CLIENT_DATA = {
    'Marta (cuidadora)':     { name: 'Marta',     shirt: 2, hair: 0 }, // camisa azul, pelo oscuro
    'Recepcionista':         { name: 'Carlos',    shirt: 0, hair: 1 }, // camisa roja, pelo marrón
    'Coordinadora':          { name: 'Elena',     shirt: 4, hair: 3 }, // camisa naranja, pelo gris
    'Director':              { name: 'Javier',    shirt: 1, hair: 0 }, // camisa azul oscura, pelo oscuro
};

// ============================================
// ESTADO DE LA ESCENA
// ============================================

/** @type {'idle'|'story'|'practice'|'success'} */
let sceneMode = 'idle';

/** @type {number} */
let animationFrameId = 0;

/** @type {number} */
let lastFrameTime = 0;

/** @type {Object|null} */
let currentClient = null;

/** @type {number} */
let clientAnimProgress = 0; // 0-1

/** @type {'entering'|'idle'|'exiting'|'reacting'} */
let clientAnimState = 'idle';

/** @type {string} */
let currentDialogue = '';

/** @type {number} */
let dialogueCharIndex = 0;

/** @type {number} */
let dialogueTimer = 0;

/** @type {number} */
let cameraZoom = 1; // 1 = normal, 1.4 = story, 1.8 = practice

/** @type {number} */
let cameraOffsetX = 0;

/** @type {number} */
let cameraOffsetY = 0;

/** @type {HTMLCanvasElement|null} */
let sceneCanvas = null;

/** @type {CanvasRenderingContext2D|null} */
let sceneCtx = null;

/** @type {number} */
let cursorBlinkTimer = 0;

/** @type {boolean} */
let cursorVisible = true;

// ============================================
// DIMENSIONES BASE (escena lógica 320x180)
// ============================================

const SCENE_W = 320;
const SCENE_H = 180;

// ============================================
// FUNCIONES DE DIBUJO BÁSICAS
// ============================================

function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawCircle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(Math.floor(x), Math.floor(y), Math.floor(r), 0, Math.PI * 2);
    ctx.fill();
}

function drawText(ctx, text, x, y, color, font = '8px "Press Start 2P", monospace', align = 'left') {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.fillText(text, Math.floor(x), Math.floor(y));
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, color, font = '7px monospace') {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = 'left';

    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for (const word of words) {
        const testLine = line + word + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && line !== '') {
            ctx.fillText(line, x, currentY);
            line = word + ' ';
            currentY += lineHeight;
        } else {
            line = testLine;
        }
    }
    ctx.fillText(line, x, currentY);
}

// ============================================
// DIBUJO DE LA ESCENA BASE (mostrador, pared, suelo, computadora)
// ============================================

function drawBackground(ctx) {
    // Suelo con patrón de baldosas
    for (let y = 140; y < SCENE_H; y += 20) {
        for (let x = -20; x < SCENE_W + 20; x += 20) {
            const offset = ((Math.floor(y / 20) % 2) === 0) ? 0 : 10;
            const tx = x + offset;
            drawRect(ctx, tx, y, 18, 18, (Math.floor((tx + y) / 20) % 2 === 0) ? SCENE_COLORS.floorColor : SCENE_COLORS.floorTile);
        }
    }

    // Pared
    drawRect(ctx, 0, 0, SCENE_W, 140, SCENE_COLORS.wallColor);

    // Sombra de pared en el suelo
    const gradient = ctx.createLinearGradient(0, 140, 0, 150);
    gradient.addColorStop(0, 'rgba(45, 42, 38, 0.15)');
    gradient.addColorStop(1, 'rgba(45, 42, 38, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 140, SCENE_W, 10);

    // Mostrador principal (base)
    drawRect(ctx, 20, 100, 280, 50, SCENE_COLORS.counterWood);

    // Frente del mostrador con paneles
    for (let i = 0; i < 7; i++) {
        const x = 30 + i * 38;
        drawRect(ctx, x, 105, 32, 38, SCENE_COLORS.counterDark);
        // Detalle de panel
        drawRect(ctx, x + 4, 109, 24, 30, SCENE_COLORS.counterLight);
    }

    // Encimera del mostrador
    drawRect(ctx, 15, 100, 290, 6, SCENE_COLORS.counterTop);

    // Computadora en el mostrador (centrada-izquierda)
    drawComputer(ctx, 80, 65);

    // Letrero del refugio en la pared
    drawRect(ctx, 180, 15, 120, 40, SCENE_COLORS.signBoard);
    drawRect(ctx, 182, 17, 116, 36, SCENE_COLORS.wallColor);
    drawText(ctx, 'REFUGIO', 188, 38, SCENE_COLORS.signText, 'bold 12px monospace', 'center');
    drawText(ctx, 'EL GATO', 188, 50, SCENE_COLORS.signText, 'bold 12px monospace', 'center');

    // Planta decorativa
    drawPlant(ctx, 280, 120);

    // Cama de gato en el suelo
    drawCatBed(ctx, 40, 145);
}

function drawComputer(ctx, x, y) {
    // Monitor (cuerpo)
    drawRect(ctx, x, y, 100, 70, SCENE_COLORS.monitorFrame);
    // Pantalla
    drawRect(ctx, x + 4, y + 4, 92, 50, SCENE_COLORS.monitorScreen);
    // Brillo sutil de pantalla
    const grad = ctx.createLinearGradient(x + 4, y + 4, x + 4, y + 54);
    grad.addColorStop(0, 'rgba(46, 74, 110, 0.1)');
    grad.addColorStop(1, 'rgba(46, 74, 110, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x + 4, y + 4, 92, 50);

    // Base del monitor
    drawRect(ctx, x + 35, y + 70, 30, 6, SCENE_COLORS.monitorFrame);
    drawRect(ctx, x + 25, y + 76, 50, 4, SCENE_COLORS.monitorFrame);

    // Teclado
    drawRect(ctx, x + 10, y + 80, 80, 14, SCENE_COLORS.keyboardBase);
    // Teclas
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 12; col++) {
            const kx = x + 12 + col * 6;
            const ky = y + 82 + row * 4;
            drawRect(ctx, kx, ky, 4, 3, (row + col) % 2 === 0 ? SCENE_COLORS.keyLight : SCENE_COLORS.keyDark);
        }
    }

    // Cursor parpadeante en pantalla (simulado)
    if (cursorVisible && sceneMode === 'practice') {
        drawRect(ctx, x + 8, y + 8, 2, 14, SCENE_COLORS.cursorColor);
    }
}

function drawPlant(ctx, x, y) {
    // Maceta
    drawRect(ctx, x - 12, y - 8, 24, 16, SCENE_COLORS.plantPot);
    drawRect(ctx, x - 10, y - 10, 20, 4, SCENE_COLORS.counterDark);
    // Hojas
    for (let i = 0; i < 5; i++) {
        const angle = (i - 2) * 0.3;
        const leafX = x + Math.sin(angle) * 18;
        const leafY = y - 18 - i * 4 - Math.cos(angle) * 10;
        drawCircle(ctx, leafX, leafY, 6, i % 2 === 0 ? SCENE_COLORS.plantLeaf : SCENE_COLORS.plantLeafLight);
    }
    // Tallo
    drawRect(ctx, x - 1, y - 8, 2, 20, SCENE_COLORS.plantLeaf);
}

function drawCatBed(ctx, x, y) {
    // Base ovalada
    drawRect(ctx, x, y, 40, 16, SCENE_COLORS.catBedDark);
    drawRect(ctx, x + 2, y + 2, 36, 10, SCENE_COLORS.catBed);
    // Almohada
    drawRect(ctx, x + 24, y, 14, 8, SCENE_COLORS.highlight);
}

function drawClient(ctx, clientData, progress, state) {
    const clientX = 320 * (1 - progress); // entra desde la derecha
    const baseY = 110;

    // Sombra del cliente
    drawCircle(ctx, clientX + 16, baseY + 48, 14, SCENE_COLORS.shadow);

    // Cuerpo
    const shirtColor = SCENE_COLORS.shirtColors[clientData.shirt];
    const hairColor = SCENE_COLORS.hairColors[clientData.hair];

    // Piernas
    drawRect(ctx, clientX + 10, baseY + 30, 6, 18, SCENE_COLORS.pantsColor);
    drawRect(ctx, clientX + 20, baseY + 30, 6, 18, SCENE_COLORS.pantsColor);
    // Zapatos
    drawRect(ctx, clientX + 8, baseY + 46, 10, 4, '#1A1A1A');
    drawRect(ctx, clientX + 18, baseY + 46, 10, 4, '#1A1A1A');

    // Torso
    drawRect(ctx, clientX + 6, baseY + 6, 24, 26, shirtColor);
    // Cuello
    drawRect(ctx, clientX + 10, baseY + 4, 16, 4, '#FFFFFF');

    // Cabeza
    drawRect(ctx, clientX + 8, baseY - 12, 20, 20, SCENE_COLORS.skinTone);
    // Pelo
    drawRect(ctx, clientX + 8, baseY - 12, 20, 8, hairColor);
    // Ojos
    drawRect(ctx, clientX + 11, baseY - 6, 2, 2, '#2D2A26');
    drawRect(ctx, clientX + 17, baseY - 6, 2, 2, '#2D2A26');
    // Boca
    drawRect(ctx, clientX + 14, baseY + 2, 4, 1, '#8B4513');

    // Brazos
    drawRect(ctx, clientX + 2, baseY + 8, 6, 18, SCENE_COLORS.skinTone);
    drawRect(ctx, clientX + 28, baseY + 8, 6, 18, SCENE_COLORS.skinTone);

    // Burbuja de diálogo
    if (state === 'idle' || state === 'reacting') {
        drawSpeechBubble(ctx, clientX + 34, baseY - 20, currentDialogue);
    }
}

function roundRectPath(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        return;
    }
    // Fallback para navegadores sin roundRect
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

function drawSpeechBubble(ctx, x, y, text) {
    const maxWidth = 160;
    const padding = 8;
    const lineHeight = 11;

    // Medir texto
    ctx.font = '7px monospace';
    const words = text.split(' ');
    let lines = [];
    let line = '';

    for (const word of words) {
        const test = line + word + ' ';
        if (ctx.measureText(test).width > maxWidth && line !== '') {
            lines.push(line);
            line = word + ' ';
        } else {
            line = test;
        }
    }
    lines.push(line);

    const bubbleWidth = Math.max(80, Math.max(...lines.map(l => ctx.measureText(l).width)) + padding * 2);
    const bubbleHeight = lines.length * lineHeight + padding * 2 + 8;

    const bx = x;
    const by = y - bubbleHeight;

    // Cuerpo de la burbuja
    ctx.fillStyle = SCENE_COLORS.bubbleBg;
    ctx.strokeStyle = SCENE_COLORS.bubbleBorder;
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    roundRectPath(ctx, bx, by, bubbleWidth, bubbleHeight, 6);
    ctx.fill();
    ctx.stroke();

    // Colita de la burbuja (apunta al cliente)
    ctx.beginPath();
    ctx.moveTo(x + 10, by + bubbleHeight);
    ctx.lineTo(x + 18, by + bubbleHeight + 8);
    ctx.lineTo(x + 2, by + bubbleHeight + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Texto
    for (let i = 0; i < lines.length; i++) {
        drawText(ctx, lines[i], bx + padding, by + padding + i * lineHeight + 10, SCENE_COLORS.textColor, '7px monospace');
    }
}

// ============================================
// CLIENTES Y ANIMACIONES
// ============================================

/**
 * Inicia la entrada de un cliente.
 * @param {string} character - Nombre del personaje (key de CLIENT_DATA)
 * @param {string} dialogue - Texto de la burbuja
 */
export function startClientEntrance(character, dialogue) {
    const data = CLIENT_DATA[character] || CLIENT_DATA['Marta (cuidadora)'];
    currentClient = { ...data, character };
    currentDialogue = dialogue;
    clientAnimProgress = 0;
    clientAnimState = 'entering';
    dialogueCharIndex = 0;
    dialogueTimer = 0;
    playClientEnter();
}

/**
 * Inicia la salida del cliente.
 */
export function startClientExit() {
    clientAnimState = 'exiting';
    playClientExit();
}

/**
 * Inicia la reacción de éxito del cliente.
 */
export function startClientReaction() {
    clientAnimState = 'reacting';
    currentDialogue = '¡Gracias!';
    dialogueCharIndex = 0;
    dialogueTimer = 0;
}

/**
 * Limpia el cliente actual.
 */
export function clearClient() {
    currentClient = null;
    clientAnimState = 'idle';
    currentDialogue = '';
    dialogueCharIndex = 0;
}

// ============================================
// CÁMARA Y MODO DE ESCENA
// ============================================

/**
 * Cambia el modo de la escena y ajusta la cámara.
 * @param {'idle'|'story'|'practice'|'success'} mode
 */
export function setSceneMode(mode) {
    sceneMode = mode;

    switch (mode) {
        case 'story':
            cameraZoom = 1.3;
            cameraOffsetX = -20;
            cameraOffsetY = -10;
            break;
        case 'practice':
            cameraZoom = 1.7;
            cameraOffsetX = -60;
            cameraOffsetY = -30;
            break;
        case 'success':
            cameraZoom = 1.2;
            cameraOffsetX = -10;
            cameraOffsetY = -5;
            break;
        default: // idle
            cameraZoom = 1.0;
            cameraOffsetX = 0;
            cameraOffsetY = 0;
    }
}

/**
 * Obtiene el modo actual.
 * @returns {string}
 */
export function getSceneMode() {
    return sceneMode;
}

/**
 * Obtiene el zoom actual de la cámara.
 * @returns {number}
 */
export function getCameraZoom() {
    return cameraZoom;
}

/**
 * Obtiene el offset de la cámara.
 * @returns {{x: number, y: number}}
 */
export function getCameraOffset() {
    return { x: cameraOffsetX, y: cameraOffsetY };
}

// ============================================
// BUCLE PRINCIPAL DE ANIMACIÓN
// ============================================

function animate(timestamp) {
    if (!sceneCtx) return;

    const dt = timestamp - lastFrameTime;
    lastFrameTime = timestamp;

    // Actualizar timers
    updateTimers(dt);

    // Limpiar canvas
    sceneCtx.clearRect(0, 0, sceneCanvas.width, sceneCanvas.height);

    // Aplicar transformación de cámara
    sceneCtx.save();
    const cx = sceneCanvas.width / 2;
    const cy = sceneCanvas.height / 2;
    sceneCtx.translate(cx, cy);
    sceneCtx.scale(cameraZoom, cameraZoom);
    sceneCtx.translate(-cx + cameraOffsetX, -cy + cameraOffsetY);

    // Dibujar fondo
    drawBackground(sceneCtx);

    // Dibujar cliente si existe
    if (currentClient) {
        const progress = Math.min(clientAnimProgress, 1);
        drawClient(sceneCtx, currentClient, progress, clientAnimState);
    }

    sceneCtx.restore();

    // Dibujar UI del editor si estamos en modo practice (se dibuja fuera de la transformación de cámara)
    // Nota: el editor real está en el DOM, esto es solo el marco visual
    if (sceneMode === 'practice') {
        drawMonitorFrame(sceneCtx);
    }

    // Cursor parpadeante
    cursorBlinkTimer += 16;
    if (cursorBlinkTimer > 500) {
        cursorBlinkTimer = 0;
        cursorVisible = !cursorVisible;
    }

    animationFrameId = requestAnimationFrame(animate);
}

function updateTimers(dt) {
    // Animación del cliente
    if (clientAnimState === 'entering') {
        clientAnimProgress = Math.min(clientAnimProgress + dt * 0.0015, 1);
        if (clientAnimProgress >= 1) {
            clientAnimState = 'idle';
            clientAnimProgress = 1;
            // Iniciar escritura de diálogo
            dialogueTimer = 0;
            dialogueCharIndex = 0;
        }
    } else if (clientAnimState === 'exiting') {
        clientAnimProgress = Math.max(clientAnimProgress - dt * 0.002, 0);
        if (clientAnimProgress <= 0) {
            clientAnimState = 'idle';
            clearClient();
        }
    } else if (clientAnimState === 'reacting') {
        // Pequeña animación de rebote
    }

    // Máquina de escribir para el diálogo
    if (dialogueCharIndex < currentDialogue.length) {
        dialogueTimer += dt;
        if (dialogueTimer > 30) { // velocidad de escritura
            dialogueTimer = 0;
            dialogueCharIndex++;
        }
    }

    // Cursor parpadeante (también se actualiza en animate)
}

function drawMonitorFrame(ctx) {
    // Marco del monitor en modo practice (solo decorativo, el editor real está en el DOM)
    const monitorX = 84;
    const monitorY = 69;
    const monitorW = 92;
    const monitorH = 50;

    // Marco exterior con brillo
    ctx.strokeStyle = SCENE_COLORS.cursorColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(monitorX * cameraZoom - cameraOffsetX * (cameraZoom - 1), monitorY * cameraZoom - cameraOffsetY * (cameraZoom - 1), monitorW * cameraZoom, monitorH * cameraZoom);
}

// ============================================
// INICIALIZACIÓN Y CONTROL
// ============================================

/**
 * Inicializa la escena en un canvas existente.
 * @param {HTMLCanvasElement} canvas
 */
export function initScene(canvas) {
    sceneCanvas = canvas;
    sceneCtx = canvas.getContext('2d');
    sceneCtx.imageSmoothingEnabled = false;

    // Ajustar tamaño del canvas (escalado entero para pixel perfect)
    const dpr = window.devicePixelRatio || 1;
    const displayW = Math.floor(SCENE_W * 2); // 640
    const displayH = Math.floor(SCENE_H * 2); // 360
    canvas.width = displayW * dpr;
    canvas.height = displayH * dpr;
    canvas.style.width = displayW + 'px';
    canvas.style.height = displayH + 'px';
    // La escena se dibuja en un espacio de 2x el logico (pixel art) para llenar el canvas
    sceneCtx.scale(dpr * 2, dpr * 2);

    // Iniciar bucle de animación
    lastFrameTime = performance.now();
    animate(lastFrameTime);
}

/**
 * Detiene la animación.
 */
export function stopScene() {
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
    }
}

/**
 * Obtiene el canvas de la escena.
 * @returns {HTMLCanvasElement|null}
 */
export function getSceneCanvas() {
    return sceneCanvas;
}

/**
 * Limpia la escena.
 */
export function resetScene() {
    sceneMode = 'idle';
    setSceneMode('idle');
    clearClient();
    stopScene();
    if (sceneCtx && sceneCanvas) {
        sceneCtx.clearRect(0, 0, sceneCanvas.width, sceneCanvas.height);
    }
}

/**
 * Inicializa audio (exportada desde audio.js, re-exportada aquí para conveniencia).
 * @returns {Promise<void>}
 */
export { initAudio, onUserInteraction, playClick, playSuccess, playError, playHint, playUnlock, playClientEnter, playClientExit } from './audio.js';