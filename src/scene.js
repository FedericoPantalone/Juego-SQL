/**
 * Escena pixel art del mostrador del refugio.
 *
 * La computadora está sobre el mostrador y los clientes llegan desde la
 * izquierda para pedir ayuda. El editor real vive en el DOM, encima de la
 * pantalla del monitor, para que se pueda escribir con el teclado.
 *
 * Todo se dibuja por código: sin imágenes, fuentes ni recursos externos.
 *
 * @module scene
 */

import { playClick, playClientEnter, playClientExit } from './audio.js';

// ============================================
// PALETA PASTEL DE LA ESCENA
// ============================================

/** @type {Record<string, string>} */
const C = {
    wall: '#E9DFF2',
    wallDark: '#D8C9E8',
    wallLight: '#F4ECF8',
    wainscot: '#DCCDE9',
    wainscotDark: '#CBB8DE',

    floor: '#D9C4B2',
    floorAlt: '#CDB6A3',
    floorLine: '#BFA693',

    counter: '#B08D78',
    counterDark: '#8A6A58',
    counterLight: '#C9A88F',
    counterTop: '#E3C8B2',
    counterShadow: '#6F5446',

    monitor: '#3B374D',
    monitorDark: '#2E2B3A',
    monitorLight: '#4A4560',
    monitorEdge: '#15121F',
    screen: '#24212F',
    screenDeep: '#1E1B28',
    screenLine: '#4A4560',

    rose: '#F7B7C9',
    roseDark: '#D98CA6',
    blue: '#A8D8EA',
    blueDark: '#6FAFC9',
    lilac: '#C9B6E4',
    lilacDark: '#9B83C4',
    mint: '#B8E6D2',
    mintDark: '#7FC3A8',
    gold: '#FFD9A0',
    goldDark: '#D9A85C',
    error: '#E88B8B',

    ink: '#2E2B3A',
    inkSoft: '#4A4358',
    inkFaint: '#6B6480',
    paper: '#FFF6E9',
    paperDim: '#F3E6D7',
    white: '#FFFDF8',

    skin: ['#F2C9A0', '#D9A47A', '#B87E5A'],
    hair: ['#4A3A34', '#8A5A3C', '#C97B5A', '#6B6480', '#2E2B3A'],
    shirts: ['#F7B7C9', '#A8D8EA', '#C9B6E4', '#B8E6D2', '#FFD9A0'],
    pants: '#4A4358',

    shadow: 'rgba(28, 25, 38, 0.28)',
    shadowSoft: 'rgba(28, 25, 38, 0.14)'
};

// ============================================
// DIMENSIONES Y ESTADO
// ============================================

const SCENE_W = 320;
const SCENE_H = 180;
const SCALE = 3;

/** @type {'idle'|'story'|'practice'|'success'} */
let sceneMode = 'idle';

/** @type {number} */
let animationFrameId = 0;

/** @type {number} */
let lastFrameTime = 0;

/** @type {HTMLCanvasElement|null} */
let sceneCanvas = null;

/** @type {CanvasRenderingContext2D|null} */
let sceneCtx = null;

/** @type {Object|null} */
let currentClient = null;

/** @type {number} */
let clientAnimProgress = 0;

/** @type {'entering'|'idle'|'exiting'|'reacting'} */
let clientAnimState = 'idle';

/**
 * Estado de la burbuja del cliente:
 * - alert: signo "!" al llegar.
 * - story: historia del caso (primer clic en el cliente).
 * - task: tarea a cumplir (segundo clic), con cruz para cerrar.
 * - closed: el jugador cerró la burbuja con la cruz.
 * - reaction: "¡Gracias!" al resolver el caso.
 * @type {'none'|'alert'|'story'|'task'|'closed'|'reaction'}
 */
let bubbleMode = 'none';

/** @type {'story'|'task'} */
let lastBubbleMode = 'story';

/** @type {string} */
let clientStory = '';

/** @type {string} */
let clientTask = '';

/** @type {{x: number, y: number, w: number, h: number}|null} */
let bubbleCloseRect = null;

/** @type {{x: number, y: number, w: number, h: number}|null} */
let clientHitRect = null;

/** @type {boolean} */
let sceneListenersBound = false;

/** @type {number} */
let clientBlinkTimer = 0;

/** @type {boolean} */
let clientBlinking = false;

/** @type {number} */
let reactionTimer = 0;

/** @type {number} */
let folderPulse = 0;

/** @type {number} */
let cursorTimer = 0;

/** @type {boolean} */
let cursorVisible = true;

/** @type {number} */
let ambientTimer = 0;

// ============================================
// DATOS DE CLIENTES
// ============================================

/** @type {Record<string, { name: string, shirt: number, hair: number, skin: number, accessory: string }>} */
const CLIENT_DATA = {
    'Marta (cuidadora)': {
        name: 'Marta',
        shirt: 2,
        hair: 0,
        skin: 0,
        accessory: 'clipboard'
    },
    'Recepcionista': {
        name: 'Carlos',
        shirt: 1,
        hair: 1,
        skin: 1,
        accessory: 'badge'
    },
    'Coordinadora': {
        name: 'Elena',
        shirt: 0,
        hair: 2,
        skin: 0,
        accessory: 'folder'
    },
    'Coordinadora de adopciones': {
        name: 'Elena',
        shirt: 3,
        hair: 2,
        skin: 1,
        accessory: 'folder'
    },
    'Director': {
        name: 'Javier',
        shirt: 4,
        hair: 3,
        skin: 2,
        accessory: 'tie'
    }
};

// ============================================
// DIBUJO BÁSICO
// ============================================

/**
 * Dibuja un rectángulo alineado al píxel.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {string} color
 */
function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

/**
 * Dibuja un rectángulo con borde duro.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {string} fill
 * @param {string} border
 * @param {number} [size=1]
 */
function box(ctx, x, y, w, h, fill, border, size = 1) {
    px(ctx, x, y, w, h, border);
    px(ctx, x + size, y + size, w - size * 2, h - size * 2, fill);
}

/**
 * Texto pixelado.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} value
 * @param {number} x
 * @param {number} y
 * @param {string} color
 * @param {string} [font]
 * @param {CanvasTextAlign} [align]
 */
function text(ctx, value, x, y, color, font = '6px monospace', align = 'left') {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, Math.floor(x), Math.floor(y));
}

/**
 * Parte un texto en líneas que caben en un ancho máximo.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} value
 * @param {number} maxWidth
 * @param {string} [font]
 * @param {number} [maxLines]
 * @returns {string[]}
 */
function wrapLines(ctx, value, maxWidth, font = '6px monospace', maxLines = 4) {
    ctx.font = font;
    const lines = [];
    const paragraphs = String(value).split(/\r?\n/);

    for (const paragraph of paragraphs) {
        const words = paragraph.trim().split(/\s+/).filter(Boolean);
        let line = '';

        for (const word of words) {
            const test = line ? `${line} ${word}` : word;
            if (ctx.measureText(test).width > maxWidth && line) {
                lines.push(line);
                line = word;
            } else {
                line = test;
            }
        }

        if (line) lines.push(line);
    }

    if (!lines.length) lines.push('');

    if (lines.length > maxLines) {
        const kept = lines.slice(0, maxLines);
        let last = kept[maxLines - 1];
        while (last && ctx.measureText(last + '..').width > maxWidth) {
            last = last.slice(0, -1);
        }
        kept[maxLines - 1] = last.replace(/\s+$/, '') + '..';
        return kept;
    }

    return lines;
}

// ============================================
// FONDO DEL REFUGIO
// ============================================

function drawRoom(ctx) {
    // Pared principal
    px(ctx, 0, 0, SCENE_W, 132, C.wall);
    px(ctx, 0, 0, SCENE_W, 4, C.wallLight);
    px(ctx, 0, 112, SCENE_W, 20, C.wainscot);
    px(ctx, 0, 112, SCENE_W, 2, C.wainscotDark);
    px(ctx, 0, 130, SCENE_W, 2, C.counterShadow);

    // Zócalo y suelo
    px(ctx, 0, 132, SCENE_W, SCENE_H - 132, C.floor);
    for (let y = 132; y < SCENE_H; y += 10) {
        for (let x = -10; x < SCENE_W + 10; x += 20) {
            const offset = (Math.floor(y / 10) % 2) * 10;
            px(ctx, x + offset, y, 19, 9, (Math.floor((x + y) / 10) % 2 === 0) ? C.floor : C.floorAlt);
            px(ctx, x + offset, y, 19, 1, C.floorLine);
        }
    }

    // Vetas verticales suaves de la pared
    for (let x = 16; x < SCENE_W; x += 32) {
        px(ctx, x, 4, 1, 108, C.wallDark);
    }

    drawWindow(ctx, 8, 22);
    drawShelves(ctx, 8, 76);
    drawSign(ctx, 10, 6);
    drawStringLights(ctx);

    // Sombra de contacto del mostrador
    px(ctx, 0, 124, SCENE_W, 8, C.shadowSoft);
}

function drawWindow(ctx, x, y) {
    // Marco exterior
    box(ctx, x, y, 60, 46, C.paper, C.ink, 2);
    // Cielo
    px(ctx, x + 3, y + 3, 54, 40, C.blue);
    px(ctx, x + 3, y + 3, 54, 8, '#C7E8F3');
    // Sol
    px(ctx, x + 44, y + 6, 8, 8, C.gold);
    px(ctx, x + 46, y + 8, 4, 4, '#FFE9BF');
    // Nubes
    px(ctx, x + 9, y + 15, 14, 4, C.white);
    px(ctx, x + 12, y + 12, 8, 3, C.white);
    px(ctx, x + 36, y + 25, 12, 3, C.white);
    px(ctx, x + 39, y + 22, 7, 3, C.white);
    // Colinas
    px(ctx, x + 3, y + 34, 54, 9, C.mint);
    px(ctx, x + 3, y + 38, 54, 5, C.mintDark);
    px(ctx, x + 14, y + 32, 12, 4, C.mint);
    px(ctx, x + 38, y + 30, 16, 6, C.mint);
    // Cruces de la ventana
    px(ctx, x + 29, y + 3, 2, 40, C.paper);
    px(ctx, x + 3, y + 23, 54, 2, C.paper);
    // Cortinas
    px(ctx, x - 3, y - 2, 8, 50, C.rose);
    px(ctx, x - 3, y - 2, 3, 50, C.roseDark);
    px(ctx, x + 55, y - 2, 8, 50, C.rose);
    px(ctx, x + 60, y - 2, 3, 50, C.roseDark);
    // Alféizar
    px(ctx, x - 5, y + 44, 70, 4, C.counterLight);
    px(ctx, x - 5, y + 48, 70, 2, C.counterDark);
}

function drawShelves(ctx, x, y) {
    // Estante
    px(ctx, x, y, 64, 4, C.counterDark);
    px(ctx, x, y, 64, 2, C.counterLight);
    px(ctx, x + 3, y + 4, 58, 2, C.shadowSoft);

    // Libros
    const books = [
        { x: 4, w: 5, h: 14, color: C.rose },
        { x: 10, w: 4, h: 12, color: C.blue },
        { x: 15, w: 6, h: 16, color: C.lilac },
        { x: 22, w: 4, h: 11, color: C.mint },
        { x: 27, w: 5, h: 15, color: C.gold },
        { x: 34, w: 4, h: 13, color: C.roseDark },
        { x: 39, w: 6, h: 10, color: C.blueDark }
    ];
    for (const book of books) {
        px(ctx, x + book.x, y - book.h, book.w, book.h, book.color);
        px(ctx, x + book.x, y - book.h, book.w, 2, C.paperDim);
        px(ctx, x + book.x + 1, y - book.h + 4, book.w - 2, 1, C.inkSoft);
    }

    // Macetita
    px(ctx, x + 49, y - 8, 9, 8, C.goldDark);
    px(ctx, x + 50, y - 10, 7, 2, C.counterDark);
    px(ctx, x + 50, y - 15, 3, 5, C.mintDark);
    px(ctx, x + 53, y - 17, 3, 7, C.mintDark);
    px(ctx, x + 47, y - 14, 3, 5, C.mint);
    px(ctx, x + 55, y - 13, 3, 4, C.mint);
}

function drawSign(ctx, x, y) {
    // Cuerda
    px(ctx, x + 8, y - 3, 1, 4, C.inkSoft);
    px(ctx, x + 49, y - 3, 1, 4, C.inkSoft);
    // Tabla
    box(ctx, x, y, 58, 14, C.gold, C.ink, 1);
    px(ctx, x + 2, y + 2, 54, 2, '#FFE9BF');
    text(ctx, 'REFUGIO', x + 29, y + 10, C.ink, 'bold 6px monospace', 'center');
    // Huellita
    px(ctx, x + 3, y + 9, 2, 2, C.roseDark);
    px(ctx, x + 1, y + 7, 1, 1, C.roseDark);
    px(ctx, x + 4, y + 6, 1, 1, C.roseDark);
    px(ctx, x + 6, y + 7, 1, 1, C.roseDark);
}

function drawStringLights(ctx) {
    px(ctx, 0, 1, SCENE_W, 1, C.inkSoft);
    const colors = [C.gold, C.rose, C.blue, C.mint, C.lilac];
    for (let i = 0; i < 12; i++) {
        const x = 10 + i * 26;
        const color = colors[i % colors.length];
        px(ctx, x, 2, 1, 2, C.inkSoft);
        px(ctx, x - 1, 4, 3, 3, color);
        px(ctx, x, 4, 1, 1, C.white);
    }
}

// ============================================
// MOSTRADOR
// ============================================

function drawCounter(ctx) {
    // Cuerpo
    px(ctx, 0, 126, SCENE_W, SCENE_H - 126, C.counter);
    px(ctx, 0, 126, SCENE_W, 6, C.counterTop);
    px(ctx, 0, 132, SCENE_W, 2, C.counterDark);
    px(ctx, 0, 176, SCENE_W, 4, C.counterShadow);

    // Paneles frontales
    for (let i = 0; i < 4; i++) {
        const x = 8 + i * 78;
        box(ctx, x, 140, 66, 30, C.counter, C.counterDark, 2);
        px(ctx, x + 4, 144, 58, 1, C.counterLight);
        // Huellita tallada
        px(ctx, x + 30, 153, 4, 3, C.counterDark);
        px(ctx, x + 27, 150, 2, 2, C.counterDark);
        px(ctx, x + 32, 149, 2, 2, C.counterDark);
        px(ctx, x + 35, 151, 2, 2, C.counterDark);
    }

    // Cartelito de la carpeta, abajo a la izquierda
    px(ctx, 10, 157, 32, 12, C.paper);
    px(ctx, 10, 157, 32, 1, C.ink);
    px(ctx, 10, 168, 32, 1, C.ink);
    px(ctx, 10, 157, 1, 12, C.ink);
    px(ctx, 41, 157, 1, 12, C.ink);
    text(ctx, 'AYUDA', 26, 165, C.ink, 'bold 5px monospace', 'center');

    // Taza de café (a la izquierda del teclado)
    px(ctx, 80, 136, 13, 11, C.paper);
    px(ctx, 81, 137, 11, 9, C.white);
    px(ctx, 93, 139, 3, 6, C.paper);
    px(ctx, 83, 139, 7, 2, C.counterDark);
    // Vapor
    px(ctx, 84, 131, 1, 3, C.paperDim);
    px(ctx, 88, 129, 1, 5, C.paperDim);

    // Gato dormido sobre el mostrador, entre el cliente y el monitor
    px(ctx, 45, 127, 24, 2, C.shadowSoft);
    px(ctx, 45, 118, 20, 9, C.inkSoft);
    px(ctx, 47, 116, 6, 4, C.inkSoft);
    px(ctx, 57, 116, 6, 4, C.inkSoft);
    px(ctx, 46, 119, 18, 6, C.ink);
    px(ctx, 50, 121, 2, 1, C.gold);
    px(ctx, 58, 121, 2, 1, C.gold);
    px(ctx, 53, 124, 4, 1, C.paper);
    px(ctx, 63, 122, 6, 2, C.ink);
    px(ctx, 67, 120, 2, 2, C.ink);
}

/**
 * Teclado grande con carcasa trapezoidal, filas de teclas, barra
 * espaciadora y bloque numérico.
 * @param {CanvasRenderingContext2D} ctx
 */
function drawKeyboard(ctx) {
    const topY = 132;
    const bottomY = 155;
    const topX = 114;
    const topW = 132;
    const bottomX = 106;
    const bottomW = 148;

    // Carcasa trapezoidal (filas de píxeles)
    for (let y = topY; y <= bottomY; y++) {
        const t = (y - topY) / (bottomY - topY);
        const x = Math.round(topX + (bottomX - topX) * t);
        const w = Math.round(topW + (bottomW - topW) * t);
        px(ctx, x, y, w, 1, C.monitorEdge);
    }

    // Interior de la carcasa
    for (let y = topY + 2; y <= bottomY - 2; y++) {
        const t = (y - topY) / (bottomY - topY);
        const x = Math.round(topX + (bottomX - topX) * t) + 2;
        const w = Math.round(topW + (bottomW - topW) * t) - 4;
        px(ctx, x, y, w, 1, y === topY + 2 ? C.monitorLight : C.monitor);
    }

    /**
     * Pinta una tecla con brillo superior y sombra inferior.
     * @param {number} x
     * @param {number} y
     * @param {number} w
     * @param {number} h
     * @param {string} color
     */
    const key = (x, y, w, h, color) => {
        px(ctx, x, y, w, h, color);
        px(ctx, x, y, w, 1, C.white);
        px(ctx, x, y + h - 1, w, 1, C.monitorDark);
    };

    // Fila de función
    for (let col = 0; col < 15; col++) {
        const color = col === 0 ? C.rose : (col % 4 === 0 ? C.gold : C.paperDim);
        key(124 + col * 6, 136, 5, 3, color);
    }

    // Filas principales
    for (let col = 0; col < 12; col++) {
        key(118 + col * 8, 140, 7, 3, col % 4 === 0 ? C.lilac : C.paper);
        key(118 + col * 8, 144, 7, 3, col % 5 === 0 ? C.blue : C.paperDim);
    }

    // Fila inferior con modificadores y barra espaciadora
    key(114, 148, 13, 4, C.lilac);
    key(129, 148, 10, 4, C.paperDim);
    key(141, 148, 46, 4, C.blue);
    key(189, 148, 10, 4, C.paperDim);
    key(201, 148, 11, 4, C.lilac);

    // Bloque numérico a la derecha
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            const y = 136 + row * 4;
            const h = row === 3 ? 4 : 3;
            const color = col === 3 ? C.gold : (row === 0 && col < 3 ? C.blue : C.paper);
            key(224 + col * 6, y, 5, h, color);
        }
    }
}

/**
 * Ratón ovalado dibujado por filas de píxeles, con rueda y botones.
 * @param {CanvasRenderingContext2D} ctx
 */
function drawMouse(ctx) {
    const x = 256;
    const y = 134;
    const widths = [8, 12, 14, 18, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 18, 16, 14, 10, 6];

    // Contorno ovalado
    for (let i = 0; i < widths.length; i++) {
        const w = widths[i];
        const rowX = x + Math.floor((20 - w) / 2);
        px(ctx, rowX, y + i, w, 1, C.monitorEdge);
    }

    // Relleno y volumen
    for (let i = 1; i < widths.length - 1; i++) {
        const w = widths[i] - 2;
        const rowX = x + Math.floor((20 - widths[i]) / 2) + 1;
        px(ctx, rowX, y + i, w, 1, C.lilac);
        if (i >= 4 && i <= 15) {
            px(ctx, rowX + 1, y + i, 1, 1, '#E2D8F0');
            px(ctx, rowX + w - 2, y + i, 1, 1, C.lilacDark);
        }
    }

    // Separación de botones y zona de la palma
    px(ctx, 265, 138, 2, 10, C.monitorEdge);
    px(ctx, 258, 147, 16, 1, C.monitorEdge);

    // Rueda central
    px(ctx, 263, 138, 6, 5, C.monitorEdge);
    px(ctx, 264, 139, 4, 3, C.mint);
    px(ctx, 265, 139, 2, 1, C.white);
}

/**
 * Periféricos del escritorio: cable, teclado y ratón.
 * @param {CanvasRenderingContext2D} ctx
 */
function drawPeripherals(ctx) {
    px(ctx, 265, 131, 2, 4, C.monitorEdge);
    drawKeyboard(ctx);
    drawMouse(ctx);
}

// ============================================
// COMPUTADORA
// ============================================

function drawComputer(ctx) {
    // Sombra
    px(ctx, 75, 6, 238, 130, C.shadow);

    // Cuerpo del monitor
    box(ctx, 70, 3, 236, 130, C.monitor, C.monitorEdge, 2);
    px(ctx, 72, 5, 232, 3, C.monitorLight);
    px(ctx, 72, 129, 232, 2, C.monitorDark);

    // Marco de la pantalla (coincide con .monitor-ui: 78,12 220x112)
    box(ctx, 76, 10, 224, 116, C.screenDeep, C.monitorEdge, 2);
    px(ctx, 78, 12, 220, 112, C.screen);

    // Tornillos y luz de encendido
    px(ctx, 74, 7, 2, 2, C.monitorLight);
    px(ctx, 300, 7, 2, 2, C.monitorLight);
    px(ctx, 74, 127, 2, 2, C.monitorDark);
    px(ctx, 300, 127, 2, 2, C.monitorDark);
    px(ctx, 286, 128, 4, 2, C.mint);
    px(ctx, 287, 128, 2, 1, C.white);

    // Rejillas del lateral
    for (let i = 0; i < 4; i++) {
        px(ctx, 301, 24 + i * 5, 3, 1, C.monitorDark);
        px(ctx, 301, 24 + i * 5, 2, 1, C.monitorLight);
    }

    // Base sobre el mostrador
    px(ctx, 154, 131, 68, 2, C.monitorDark);
    px(ctx, 150, 132, 76, 2, C.monitor);
    px(ctx, 152, 132, 72, 1, C.monitorLight);

    drawScreenContent(ctx);

    // Gatito acostado encima del monitor
    drawMonitorCat(ctx);
}

function drawScreenContent(ctx) {
    const x = 78;
    const y = 12;

    // Fondo y barra superior
    px(ctx, x, y, 220, 112, C.screen);
    px(ctx, x, y, 220, 9, '#302B40');
    px(ctx, x + 4, y + 3, 2, 2, C.rose);
    px(ctx, x + 8, y + 3, 2, 2, C.gold);
    px(ctx, x + 12, y + 3, 2, 2, C.mint);

    // Ventana de terminal
    box(ctx, x + 8, y + 14, 196, 90, C.screenDeep, C.screenLine, 1);
    px(ctx, x + 9, y + 15, 194, 8, C.lilac);
    text(ctx, 'sql_quest.exe', x + 13, y + 22, C.ink, 'bold 5px monospace');

    // Renglones de código
    const lines = [
        { color: C.rose, width: 26, y: 31 },
        { color: C.blue, width: 50, y: 39 },
        { color: C.mint, width: 40, y: 47 },
        { color: C.gold, width: 58, y: 55 },
        { color: C.lilac, width: 33, y: 63 }
    ];
    for (const line of lines) {
        px(ctx, x + 14, y + line.y, 12, 3, line.color);
        px(ctx, x + 30, y + line.y, line.width, 2, C.screenLine);
    }

    // Gatito de fondo de pantalla
    px(ctx, x + 160, y + 44, 30, 22, C.inkSoft);
    px(ctx, x + 163, y + 40, 7, 6, C.inkSoft);
    px(ctx, x + 177, y + 40, 7, 6, C.inkSoft);
    px(ctx, x + 162, y + 46, 26, 18, C.ink);
    px(ctx, x + 166, y + 51, 3, 3, C.gold);
    px(ctx, x + 178, y + 51, 3, 3, C.gold);
    px(ctx, x + 172, y + 57, 5, 1, C.paper);
    px(ctx, x + 169, y + 49, 2, 2, C.rose);
    px(ctx, x + 180, y + 49, 2, 2, C.rose);
    // Cola
    px(ctx, x + 188, y + 59, 7, 2, C.ink);
    px(ctx, x + 194, y + 55, 2, 5, C.ink);

    // Cursor parpadeante
    if (cursorVisible) {
        px(ctx, x + 14, y + 70, 6, 2, C.mint);
    }

    // Brillo de pantalla
    px(ctx, x + 11, y + 16, 1, 84, 'rgba(255,255,255,0.08)');
    px(ctx, x + 11, y + 16, 176, 1, 'rgba(255,255,255,0.08)');
}

function drawMonitorCat(ctx) {
    // Gato pan de molde sobre el monitor
    const cx = 160;
    px(ctx, cx, -3, 30, 8, C.inkSoft);
    px(ctx, cx + 2, -5, 6, 4, C.inkSoft);
    px(ctx, cx + 20, -5, 6, 4, C.inkSoft);
    px(ctx, cx + 1, -2, 28, 6, C.ink);
    px(ctx, cx + 5, -1, 2, 1, C.gold);
    px(ctx, cx + 14, -1, 2, 1, C.gold);
    px(ctx, cx + 9, 1, 4, 1, C.paper);
    // Cola colgando
    px(ctx, cx + 28, 0, 3, 2, C.ink);
    px(ctx, cx + 30, 2, 2, 5, C.ink);
    px(ctx, cx + 29, 6, 2, 2, C.inkSoft);
    // Patitas
    px(ctx, cx + 5, 3, 3, 2, C.inkSoft);
    px(ctx, cx + 17, 3, 3, 2, C.inkSoft);
}

// ============================================
// CARPETA DEL JUEGO
// ============================================

function drawFolder(ctx) {
    const x = 278;
    const y = 133;

    // Sombra
    px(ctx, x + 2, y + 4, 30, 23, C.shadow);

    // Papeles que asoman
    px(ctx, x + 4, y - 4, 16, 10, C.paper);
    px(ctx, x + 7, y - 6, 16, 10, C.blue);
    px(ctx, x + 9, y - 4, 10, 2, C.inkSoft);

    // Carpeta
    px(ctx, x, y + 2, 30, 23, C.goldDark);
    px(ctx, x + 1, y + 3, 28, 21, C.gold);
    px(ctx, x + 2, y, 12, 4, C.goldDark);
    px(ctx, x + 3, y + 1, 10, 3, C.gold);

    // Detalles
    px(ctx, x + 5, y + 9, 16, 2, C.rose);
    px(ctx, x + 5, y + 14, 20, 1, C.inkSoft);
    px(ctx, x + 5, y + 18, 14, 1, C.inkSoft);
    px(ctx, x + 22, y + 16, 4, 4, C.roseDark);
    px(ctx, x + 23, y + 17, 2, 2, C.rose);

    // Brillo de tarjeta nueva
    if (folderPulse > 0) {
        const blink = Math.floor(folderPulse / 120) % 2 === 0;
        if (blink) {
            px(ctx, x - 4, y + 2, 3, 3, C.white);
            px(ctx, x + 31, y + 8, 2, 2, C.white);
            px(ctx, x + 6, y - 10, 2, 2, C.white);
            px(ctx, x + 20, y + 27, 3, 2, C.white);
        }
    }
}

// ============================================
// CLIENTES
// ============================================

/**
 * Dibuja al cliente que pide ayuda, grande y con rasgos propios:
 * pelo, ropa, accesorio, parpadeo y reacción de éxito.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ name: string, shirt: number, hair: number, skin: number, accessory: string }} client
 * @param {number} progress
 * @param {'entering'|'idle'|'exiting'|'reacting'} state
 */
function drawClient(ctx, client, progress, state) {
    const homeX = 1;
    const clientX = -64 + (homeX + 64) * progress;
    const L = clientX;
    const bob = state === 'entering' || state === 'exiting'
        ? Math.sin(performance.now() / 110) * 1.5
        : 0;
    const reactionBounce = state === 'reacting'
        ? Math.sin(reactionTimer / 60) * 2
        : 0;
    const baseY = 98 + bob + reactionBounce;

    // Zona clickeable del cliente (coordenadas lógicas de la escena)
    if (state === 'idle' || state === 'reacting') {
        clientHitRect = { x: clientX, y: baseY - 42, w: 48, h: 70 };
    } else {
        clientHitRect = null;
    }

    const shirt = C.shirts[client.shirt % C.shirts.length];
    const hair = C.hair[client.hair % C.hair.length];
    const skin = C.skin[client.skin % C.skin.length];
    const skinShade = 'rgba(92, 58, 40, 0.22)';
    const faceShade = 'rgba(92, 58, 40, 0.10)';
    const clothShade = 'rgba(46, 43, 58, 0.18)';
    const clothLight = 'rgba(255, 253, 248, 0.35)';
    const hairShade = 'rgba(46, 43, 58, 0.18)';
    const hairShine = 'rgba(255, 253, 248, 0.24)';

    // Piernas (quedan ocultas por el mostrador)
    px(ctx, L + 14, baseY + 30, 8, 24, C.pants);
    px(ctx, L + 26, baseY + 30, 8, 24, C.pants);

    // Torso con hombros redondeados
    px(ctx, L + 10, baseY + 2, 28, 42, shirt);
    px(ctx, L + 7, baseY + 4, 34, 40, shirt);
    px(ctx, L + 6, baseY + 7, 36, 37, shirt);
    // Volumen de la camiseta
    px(ctx, L + 38, baseY + 8, 4, 20, clothShade);
    px(ctx, L + 6, baseY + 10, 2, 18, clothShade);
    px(ctx, L + 11, baseY + 4, 7, 2, clothLight);
    px(ctx, L + 12, baseY + 6, 3, 1, clothLight);

    // Cuello de la camiseta y cuello
    px(ctx, L + 17, baseY + 2, 14, 3, clothShade);
    px(ctx, L + 19, baseY - 2, 10, 7, skin);
    px(ctx, L + 19, baseY - 2, 10, 3, skinShade);
    px(ctx, L + 18, baseY + 5, 12, 1, clothShade);
    px(ctx, L + 20, baseY + 6, 8, 1, clothLight);

    // Botones de la camisa
    px(ctx, L + 23, baseY + 10, 2, 2, clothShade);
    px(ctx, L + 23, baseY + 16, 2, 2, clothShade);
    px(ctx, L + 23, baseY + 22, 2, 2, clothShade);

    // Mangas
    px(ctx, L + 1, baseY + 8, 6, 17, shirt);
    px(ctx, L + 41, baseY + 8, 6, 17, shirt);
    px(ctx, L + 1, baseY + 8, 6, 2, clothLight);
    px(ctx, L + 41, baseY + 8, 6, 2, clothLight);
    px(ctx, L + 1, baseY + 21, 6, 4, clothShade);
    px(ctx, L + 41, baseY + 21, 6, 4, clothShade);

    // Manos apoyadas en el mostrador
    px(ctx, L + 2, baseY + 23, 4, 5, skin);
    px(ctx, L + 42, baseY + 23, 4, 5, skin);
    px(ctx, L + 3, baseY + 26, 2, 1, skinShade);
    px(ctx, L + 43, baseY + 26, 2, 1, skinShade);

    // Pelo trasero
    px(ctx, L + 8, baseY - 36, 32, 20, hair);
    px(ctx, L + 6, baseY - 32, 36, 24, hair);
    if (client.hair === 2) {
        // Melena larga cayendo sobre los hombros
        px(ctx, L + 4, baseY - 28, 7, 34, hair);
        px(ctx, L + 37, baseY - 28, 7, 34, hair);
        px(ctx, L + 5, baseY + 6, 5, 5, hair);
        px(ctx, L + 38, baseY + 6, 5, 5, hair);
        px(ctx, L + 4, baseY, 2, 10, hairShade);
        px(ctx, L + 42, baseY, 2, 10, hairShade);
    }

    // Orejas
    px(ctx, L + 7, baseY - 21, 3, 8, skin);
    px(ctx, L + 38, baseY - 21, 3, 8, skin);
    px(ctx, L + 8, baseY - 19, 1, 4, skinShade);
    px(ctx, L + 39, baseY - 19, 1, 4, skinShade);

    // Cara redondeada
    px(ctx, L + 12, baseY - 31, 24, 31, skin);
    px(ctx, L + 10, baseY - 28, 28, 25, skin);
    px(ctx, L + 12, baseY - 4, 24, 4, skin);
    px(ctx, L + 35, baseY - 26, 3, 20, faceShade);
    px(ctx, L + 13, baseY - 3, 22, 3, faceShade);

    // Pelo: corona común y brillo
    px(ctx, L + 12, baseY - 37, 24, 2, hair);
    px(ctx, L + 9, baseY - 36, 30, 4, hair);
    px(ctx, L + 8, baseY - 33, 32, 6, hair);
    px(ctx, L + 12, baseY - 35, 8, 1, hairShine);
    px(ctx, L + 10, baseY - 33, 4, 1, hairShine);
    px(ctx, L + 37, baseY - 30, 3, 2, hairShade);

    // Estilos de flequillo y patillas
    if (client.hair === 0) {
        // Bob con flequillo y pinza
        px(ctx, L + 8, baseY - 29, 3, 21, hair);
        px(ctx, L + 37, baseY - 29, 3, 21, hair);
        px(ctx, L + 10, baseY - 29, 28, 3, hair);
        px(ctx, L + 21, baseY - 27, 6, 2, skin);
        px(ctx, L + 30, baseY - 30, 4, 2, C.mint);
        px(ctx, L + 31, baseY - 30, 1, 1, C.white);
        px(ctx, L + 8, baseY - 9, 3, 1, hairShade);
        px(ctx, L + 37, baseY - 9, 3, 1, hairShade);
    } else if (client.hair === 1) {
        // Pelo corto despeinado
        px(ctx, L + 13, baseY - 40, 4, 4, hair);
        px(ctx, L + 20, baseY - 41, 5, 5, hair);
        px(ctx, L + 28, baseY - 39, 4, 4, hair);
        px(ctx, L + 34, baseY - 37, 3, 3, hair);
        px(ctx, L + 8, baseY - 31, 3, 8, hair);
        px(ctx, L + 37, baseY - 31, 3, 8, hair);
        px(ctx, L + 10, baseY - 28, 6, 4, hair);
        px(ctx, L + 19, baseY - 28, 5, 3, hair);
        px(ctx, L + 27, baseY - 28, 7, 4, hair);
        px(ctx, L + 34, baseY - 28, 4, 3, hair);
    } else if (client.hair === 2) {
        // Melena larga con raya lateral
        px(ctx, L + 6, baseY - 31, 5, 17, hair);
        px(ctx, L + 37, baseY - 31, 5, 17, hair);
        px(ctx, L + 11, baseY - 28, 17, 4, hair);
        px(ctx, L + 10, baseY - 27, 5, 3, hair);
        px(ctx, L + 27, baseY - 29, 7, 3, hair);
        px(ctx, L + 33, baseY - 28, 5, 3, hair);
        px(ctx, L + 11, baseY - 29, 4, 2, C.rose);
        px(ctx, L + 12, baseY - 29, 1, 1, C.white);
        px(ctx, L + 6, baseY + 2, 5, 2, hairShade);
        px(ctx, L + 37, baseY + 2, 5, 2, hairShade);
    } else if (client.hair === 3) {
        // Peinado engominado con raya
        px(ctx, L + 8, baseY - 31, 3, 10, hair);
        px(ctx, L + 37, baseY - 31, 3, 9, hair);
        px(ctx, L + 10, baseY - 28, 10, 4, hair);
        px(ctx, L + 25, baseY - 27, 13, 3, hair);
        px(ctx, L + 20, baseY - 27, 5, 2, skin);
    } else {
        // Rizos cortos
        px(ctx, L + 10, baseY - 40, 8, 4, hair);
        px(ctx, L + 17, baseY - 42, 10, 5, hair);
        px(ctx, L + 27, baseY - 40, 9, 4, hair);
        px(ctx, L + 8, baseY - 32, 3, 10, hair);
        px(ctx, L + 37, baseY - 32, 3, 10, hair);
        px(ctx, L + 10, baseY - 28, 5, 3, hair);
        px(ctx, L + 17, baseY - 28, 6, 3, hair);
        px(ctx, L + 25, baseY - 28, 6, 3, hair);
        px(ctx, L + 33, baseY - 28, 5, 3, hair);
    }

    // Cejas
    px(ctx, L + 15, baseY - 24, 5, 1, C.inkSoft);
    px(ctx, L + 28, baseY - 24, 5, 1, C.inkSoft);

    // Ojos grandes con brillo
    if (clientBlinking) {
        px(ctx, L + 15, baseY - 18, 5, 1, C.ink);
        px(ctx, L + 28, baseY - 18, 5, 1, C.ink);
    } else {
        px(ctx, L + 15, baseY - 20, 5, 6, C.ink);
        px(ctx, L + 28, baseY - 20, 5, 6, C.ink);
        px(ctx, L + 16, baseY - 19, 2, 2, C.white);
        px(ctx, L + 29, baseY - 19, 2, 2, C.white);
        px(ctx, L + 18, baseY - 16, 1, 1, '#8E88A0');
        px(ctx, L + 31, baseY - 16, 1, 1, '#8E88A0');
    }

    // Nariz, mejillas y sonrisa
    px(ctx, L + 23, baseY - 13, 3, 2, skinShade);
    px(ctx, L + 12, baseY - 11, 4, 2, C.rose);
    px(ctx, L + 32, baseY - 11, 4, 2, C.rose);
    px(ctx, L + 20, baseY - 8, 2, 1, C.inkSoft);
    px(ctx, L + 26, baseY - 8, 2, 1, C.inkSoft);
    px(ctx, L + 21, baseY - 7, 6, 1, C.inkSoft);
    px(ctx, L + 22, baseY - 6, 4, 1, C.rose);

    // Detalles propios de cada personaje
    if (client.accessory === 'tie') {
        // Gafas del director
        const gy = baseY - 22;
        px(ctx, L + 13, gy, 9, 1, C.ink);
        px(ctx, L + 13, gy + 9, 9, 1, C.ink);
        px(ctx, L + 13, gy, 1, 10, C.ink);
        px(ctx, L + 21, gy, 1, 10, C.ink);
        px(ctx, L + 26, gy, 9, 1, C.ink);
        px(ctx, L + 26, gy + 9, 9, 1, C.ink);
        px(ctx, L + 26, gy, 1, 10, C.ink);
        px(ctx, L + 34, gy, 1, 10, C.ink);
        px(ctx, L + 22, gy + 3, 4, 1, C.ink);
        px(ctx, L + 9, gy + 2, 4, 1, C.ink);
        px(ctx, L + 35, gy + 2, 4, 1, C.ink);
        px(ctx, L + 15, gy + 2, 1, 3, 'rgba(255, 255, 255, 0.45)');
        px(ctx, L + 28, gy + 2, 1, 3, 'rgba(255, 255, 255, 0.45)');
    } else if (client.accessory === 'folder') {
        // Pendientes dorados
        px(ctx, L + 7, baseY - 13, 2, 2, C.gold);
        px(ctx, L + 39, baseY - 13, 2, 2, C.gold);
        px(ctx, L + 7, baseY - 13, 1, 1, C.white);
        px(ctx, L + 39, baseY - 13, 1, 1, C.white);
    }

    // Accesorios en primer plano
    if (client.accessory === 'clipboard') {
        // Tabla de madera con hoja y pinza
        px(ctx, L + 9, baseY + 6, 22, 30, C.ink);
        px(ctx, L + 10, baseY + 7, 20, 28, C.counterLight);
        px(ctx, L + 10, baseY + 7, 20, 1, C.paperDim);
        px(ctx, L + 12, baseY + 12, 16, 22, C.paper);
        px(ctx, L + 12, baseY + 12, 16, 1, C.paperDim);
        px(ctx, L + 15, baseY + 3, 10, 6, C.ink);
        px(ctx, L + 16, baseY + 4, 8, 4, C.inkFaint);
        px(ctx, L + 17, baseY + 4, 6, 1, C.paperDim);
        // Tildes y renglones
        px(ctx, L + 14, baseY + 15, 3, 1, C.mintDark);
        px(ctx, L + 14, baseY + 16, 1, 2, C.mintDark);
        px(ctx, L + 18, baseY + 17, 8, 1, C.inkSoft);
        px(ctx, L + 14, baseY + 20, 3, 1, C.mintDark);
        px(ctx, L + 14, baseY + 21, 1, 2, C.mintDark);
        px(ctx, L + 18, baseY + 22, 7, 1, C.inkSoft);
        px(ctx, L + 14, baseY + 25, 3, 1, C.roseDark);
        px(ctx, L + 18, baseY + 26, 8, 1, C.inkSoft);
        // Mano sujetando la tabla
        px(ctx, L + 5, baseY + 18, 6, 6, skin);
        px(ctx, L + 6, baseY + 17, 4, 2, skin);
        px(ctx, L + 5, baseY + 21, 7, 1, skinShade);
    } else if (client.accessory === 'folder') {
        // Carpeta dorada con pestaña
        px(ctx, L + 8, baseY + 8, 22, 21, C.ink);
        px(ctx, L + 9, baseY + 9, 20, 19, C.gold);
        px(ctx, L + 9, baseY + 9, 20, 1, '#FFE9BF');
        px(ctx, L + 14, baseY + 6, 12, 4, C.ink);
        px(ctx, L + 15, baseY + 7, 10, 2, C.goldDark);
        px(ctx, L + 9, baseY + 12, 20, 2, C.goldDark);
        px(ctx, L + 11, baseY + 16, 12, 2, C.rose);
        px(ctx, L + 11, baseY + 20, 14, 1, C.inkSoft);
        px(ctx, L + 11, baseY + 23, 9, 1, C.inkSoft);
        px(ctx, L + 5, baseY + 18, 6, 6, skin);
        px(ctx, L + 6, baseY + 17, 4, 2, skin);
        px(ctx, L + 5, baseY + 21, 7, 1, skinShade);
    } else if (client.accessory === 'tie') {
        // Corbata con franjas
        px(ctx, L + 20, baseY + 4, 8, 4, C.roseDark);
        px(ctx, L + 22, baseY + 4, 4, 2, C.rose);
        px(ctx, L + 19, baseY + 8, 10, 4, C.roseDark);
        px(ctx, L + 20, baseY + 12, 8, 10, C.roseDark);
        px(ctx, L + 21, baseY + 22, 6, 4, C.roseDark);
        px(ctx, L + 23, baseY + 26, 2, 2, C.roseDark);
        px(ctx, L + 20, baseY + 14, 4, 2, C.rose);
        px(ctx, L + 23, baseY + 16, 5, 2, C.rose);
        px(ctx, L + 21, baseY + 20, 4, 2, C.rose);
    } else if (client.accessory === 'badge') {
        // Cordón e identificación
        px(ctx, L + 19, baseY + 5, 1, 3, C.blueDark);
        px(ctx, L + 20, baseY + 8, 1, 3, C.blueDark);
        px(ctx, L + 21, baseY + 11, 1, 2, C.blueDark);
        px(ctx, L + 28, baseY + 5, 1, 3, C.blueDark);
        px(ctx, L + 27, baseY + 8, 1, 3, C.blueDark);
        px(ctx, L + 26, baseY + 11, 1, 2, C.blueDark);
        px(ctx, L + 19, baseY + 13, 14, 10, C.ink);
        px(ctx, L + 20, baseY + 14, 12, 8, C.paper);
        px(ctx, L + 20, baseY + 14, 12, 3, C.blue);
        px(ctx, L + 22, baseY + 18, 3, 3, C.mintDark);
        px(ctx, L + 26, baseY + 18, 4, 1, C.inkSoft);
        px(ctx, L + 26, baseY + 20, 3, 1, C.inkSoft);
    }

    // Reacción: corazoncitos
    if (state === 'reacting' && reactionTimer > 0) {
        const heartY = baseY - 48 - Math.floor((1200 - reactionTimer) / 90);
        drawHeart(ctx, L + 0, heartY, C.rose);
        drawHeart(ctx, L + 37, heartY + 8, C.roseDark);
        drawHeart(ctx, L + 19, heartY - 8, C.gold);
    }
}

/**
 * Limpia el markdown mínimo de una historia o tarea para mostrarla en la burbuja.
 * @param {string} value
 * @returns {string}
 */
function cleanDialogue(value) {
    return String(value || '')
        .replace(/\*\*/g, '')
        .replace(/`/g, '')
        .trim();
}

/**
 * Dibuja la burbuja de diálogo por delante del mostrador y del monitor.
 * Se llama después de dibujar la computadora para que nunca quede tapada.
 * El aviso "!" y el "¡Gracias!" van arriba; la historia y la tarea van abajo,
 * sobre el escritorio, para no taparle la cara al cliente.
 * @param {CanvasRenderingContext2D} ctx
 */
function drawClientBubble(ctx) {
    bubbleCloseRect = null;
    if (!currentClient) return;
    if (clientAnimState !== 'idle' && clientAnimState !== 'reacting') return;
    if (bubbleMode === 'none' || bubbleMode === 'closed') return;

    const x = 6;
    const topY = 12;

    if (bubbleMode === 'alert') {
        drawSpeechBubble(ctx, x, topY, '!', currentClient.name, { maxBubbleW: 110, closable: false });
    } else if (bubbleMode === 'reaction') {
        drawSpeechBubble(ctx, x, topY, '¡Gracias!', currentClient.name, { maxBubbleW: 110, closable: false });
    } else {
        const value = bubbleMode === 'story' ? clientStory : clientTask;
        drawSpeechBubble(ctx, x, topY, value, currentClient.name, {
            maxBubbleW: 220,
            closable: true,
            bottomAligned: true,
            bottomY: 175
        });
    }
}

function drawHeart(ctx, x, y, color) {
    px(ctx, x + 1, y, 3, 2, color);
    px(ctx, x + 5, y, 3, 2, color);
    px(ctx, x, y + 2, 9, 2, color);
    px(ctx, x + 1, y + 4, 7, 2, color);
    px(ctx, x + 2, y + 6, 5, 1, color);
    px(ctx, x + 3, y + 7, 3, 1, color);
    px(ctx, x + 4, y + 8, 1, 1, color);
}

/**
 * Dibuja una burbuja de diálogo con etiqueta de nombre.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {string} value
 * @param {string} name
 * @param {{maxBubbleW?: number, closable?: boolean, bottomAligned?: boolean, bottomY?: number}} [options]
 */
function drawSpeechBubble(ctx, x, y, value, name, options = {}) {
    const font = '6px monospace';
    const lineH = 8;
    const maxBubbleW = options.maxBubbleW || 158;
    const closable = Boolean(options.closable);
    const bottomAligned = Boolean(options.bottomAligned);
    const maxTextWidth = maxBubbleW - (closable ? 22 : 14);
    const lines = wrapLines(ctx, value, maxTextWidth, font, 16);
    ctx.font = font;
    const textWidth = Math.max(...lines.map(line => ctx.measureText(line).width), 12);
    const bubbleW = Math.min(Math.max(Math.ceil(textWidth) + (closable ? 22 : 14), 34), maxBubbleW);
    const bubbleH = lines.length * lineH + 8;

    // Si va abajo, se ancla al borde inferior y crece hacia arriba.
    if (bottomAligned) {
        y = (options.bottomY ?? 175) - bubbleH;
    }

    // Etiqueta con el nombre (a la derecha de la cola si la burbuja va abajo)
    const nameWidth = Math.max(28, name.length * 5 + 8);
    const tagX = bottomAligned ? x + 22 : x + 3;
    px(ctx, tagX, y - 9, nameWidth, 8, C.roseDark);
    px(ctx, tagX, y - 9, nameWidth, 1, C.ink);
    px(ctx, tagX, y - 2, nameWidth, 1, C.ink);
    px(ctx, tagX, y - 9, 1, 8, C.ink);
    px(ctx, tagX + nameWidth - 1, y - 9, 1, 8, C.ink);
    text(ctx, name, tagX + 4, y - 3, C.ink, 'bold 5px monospace');

    // Sombra
    px(ctx, x + 2, y + 2, bubbleW, bubbleH, C.shadowSoft);

    // Cuerpo
    px(ctx, x, y, bubbleW, bubbleH, C.ink);
    px(ctx, x + 2, y + 2, bubbleW - 4, bubbleH - 4, C.paper);
    px(ctx, x + 2, y + 2, bubbleW - 4, 2, C.white);

    // Cola
    if (bottomAligned) {
        // Cola superior izquierda apuntando al cliente
        px(ctx, x + 2, y - 10, 4, 2, C.ink);
        px(ctx, x + 4, y - 8, 4, 2, C.ink);
        px(ctx, x + 6, y - 6, 5, 2, C.ink);
        px(ctx, x + 8, y - 4, 6, 2, C.ink);
        px(ctx, x + 10, y - 2, 7, 2, C.ink);
        px(ctx, x + 11, y, 8, 1, C.ink);
        px(ctx, x + 12, y, 6, 2, C.paper);
    } else {
        px(ctx, x + 10, y + bubbleH, 8, 2, C.ink);
        px(ctx, x + 12, y + bubbleH + 2, 5, 2, C.ink);
        px(ctx, x + 14, y + bubbleH + 4, 2, 2, C.ink);
        px(ctx, x + 12, y + bubbleH, 5, 1, C.paper);
    }

    // Texto
    for (let i = 0; i < lines.length; i++) {
        text(ctx, lines[i], x + 6, y + 10 + i * lineH, C.ink, font);
    }

    // Crucecita para cerrar la burbuja
    if (closable) {
        const bx = Math.floor(x + bubbleW - 11);
        const by = Math.floor(y + 2);
        px(ctx, bx, by, 9, 9, C.ink);
        px(ctx, bx + 1, by + 1, 7, 7, C.rose);

        const xPattern = [
            1, 0, 0, 0, 1,
            0, 1, 0, 1, 0,
            0, 0, 1, 0, 0,
            0, 1, 0, 1, 0,
            1, 0, 0, 0, 1
        ];
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col < 5; col++) {
                if (xPattern[row * 5 + col]) {
                    px(ctx, bx + 2 + col, by + 2 + row, 1, 1, C.ink);
                }
            }
        }

        // Área de clic ligeramente más grande que el icono para acertar con facilidad.
        bubbleCloseRect = { x: bx - 1, y: by - 1, w: 11, h: 11 };
    }
}

// ============================================
// EFECTOS DE MODO
// ============================================

function drawPracticeGlow(ctx) {
    if (sceneMode !== 'practice') return;

    const pulse = (Math.sin(performance.now() / 320) + 1) / 2;
    const alpha = 0.35 + pulse * 0.3;
    ctx.strokeStyle = `rgba(168, 216, 234, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(74, 8, 228, 120);

    ctx.strokeStyle = `rgba(201, 182, 228, ${alpha * 0.7})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(70, 4, 236, 128);

    // Chispitas en las esquinas de la pantalla
    if (pulse > 0.7) {
        px(ctx, 72, 6, 3, 3, C.white);
        px(ctx, 299, 6, 3, 3, C.white);
        px(ctx, 72, 122, 3, 3, C.white);
        px(ctx, 299, 122, 3, 3, C.white);
    }
}

function drawAmbient(ctx) {
    // Polvillo flotante muy sutil, para que la escena respire.
    const t = ambientTimer / 1000;
    for (let i = 0; i < 6; i++) {
        const x = (20 + i * 53 + Math.sin(t + i) * 8) % SCENE_W;
        const y = 18 + ((i * 23 + t * 4) % 88);
        px(ctx, x, y, 1, 1, 'rgba(255, 246, 233, 0.35)');
    }
}

// ============================================
// BUCLE DE ANIMACIÓN
// ============================================

function updateTimers(dt) {
    if (clientAnimState === 'entering') {
        clientAnimProgress = Math.min(clientAnimProgress + dt * 0.0014, 1);
        if (clientAnimProgress >= 1) {
            clientAnimState = 'idle';
            clientAnimProgress = 1;
        }
    } else if (clientAnimState === 'exiting') {
        clientAnimProgress = Math.max(clientAnimProgress - dt * 0.0019, 0);
        if (clientAnimProgress <= 0) {
            clientAnimState = 'idle';
            clearClient();
        }
    } else if (clientAnimState === 'reacting') {
        reactionTimer = Math.max(0, reactionTimer - dt);
        if (reactionTimer === 0) {
            clientAnimState = 'idle';
        }
    }

    clientBlinkTimer += dt;
    if (clientBlinkTimer > 2600) {
        clientBlinking = !clientBlinking;
        clientBlinkTimer = 0;
    }

    cursorTimer += dt;
    if (cursorTimer > 520) {
        cursorTimer = 0;
        cursorVisible = !cursorVisible;
    }

    if (folderPulse > 0) folderPulse = Math.max(0, folderPulse - dt);
    ambientTimer += dt;
}

function animate(timestamp) {
    if (!sceneCtx) return;

    const dt = Math.min(timestamp - lastFrameTime, 80);
    lastFrameTime = timestamp;
    updateTimers(dt);

    const ctx = sceneCtx;
    ctx.clearRect(0, 0, SCENE_W, SCENE_H);

    drawRoom(ctx);

    if (currentClient) {
        const progress = Math.min(clientAnimProgress, 1);
        drawClient(ctx, currentClient, progress, clientAnimState);
    }

    drawCounter(ctx);
    drawComputer(ctx);
    drawPeripherals(ctx);
    drawFolder(ctx);
    drawPracticeGlow(ctx);
    drawClientBubble(ctx);
    drawAmbient(ctx);

    animationFrameId = requestAnimationFrame(animate);
}

// ============================================
// INTERACCIÓN CON EL CLIENTE
// ============================================

/**
 * Indica si el cliente puede recibir clics.
 * @returns {boolean}
 */
function canInteractWithClient() {
    return Boolean(currentClient) && (clientAnimState === 'idle' || clientAnimState === 'reacting');
}

/**
 * Comprueba si un punto lógico cae dentro de un rectángulo.
 * @param {{x: number, y: number}} point
 * @param {{x: number, y: number, w: number, h: number}|null} rect
 * @returns {boolean}
 */
function pointInRect(point, rect) {
    if (!rect) return false;
    return point.x >= rect.x && point.x <= rect.x + rect.w &&
        point.y >= rect.y && point.y <= rect.y + rect.h;
}

/**
 * Convierte un evento de puntero a coordenadas lógicas de la escena,
 * teniendo en cuenta cómo se muestra el canvas (object-fit / escalado).
 * @param {HTMLCanvasElement} canvas
 * @param {MouseEvent} event
 * @returns {{x: number, y: number}|null}
 */
function getScenePoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const scale = Math.max(rect.width / SCENE_W, rect.height / SCENE_H);
    const displayW = SCENE_W * scale;
    const displayH = SCENE_H * scale;
    const offsetX = (rect.width - displayW) / 2;
    const offsetY = (rect.height - displayH) / 2;

    return {
        x: (event.clientX - rect.left - offsetX) / scale,
        y: (event.clientY - rect.top - offsetY) / scale
    };
}

/**
 * Avanza el mensaje del cliente: "!" -> historia -> tarea -> tarea.
 */
function advanceClientBubble() {
    if (!canInteractWithClient() || clientAnimState === 'reacting') return;

    if (bubbleMode === 'alert') {
        bubbleMode = 'story';
        lastBubbleMode = 'story';
    } else if (bubbleMode === 'story') {
        bubbleMode = 'task';
        lastBubbleMode = 'task';
    } else if (bubbleMode === 'closed') {
        bubbleMode = lastBubbleMode;
    } else if (bubbleMode === 'none') {
        bubbleMode = 'story';
        lastBubbleMode = 'story';
    }
    // Si ya se muestra la tarea, se mantiene visible.
    playClick();
}

/**
 * Oculta la burbuja actual con la crucecita.
 */
function closeClientBubble() {
    if (bubbleMode !== 'story' && bubbleMode !== 'task') return;
    lastBubbleMode = bubbleMode;
    bubbleMode = 'closed';
    bubbleCloseRect = null;
    playClick();
}

/**
 * Gestiona el clic sobre la escena: crucecita de la burbuja o cliente.
 * @param {MouseEvent} event
 */
function handleSceneClick(event) {
    if (!sceneCanvas) return;
    const point = getScenePoint(sceneCanvas, event);
    if (!point) return;

    if (pointInRect(point, bubbleCloseRect)) {
        closeClientBubble();
        return;
    }
    if (canInteractWithClient() && pointInRect(point, clientHitRect)) {
        advanceClientBubble();
    }
}

/**
 * Cambia el cursor a puntero cuando se puede interactuar.
 * @param {MouseEvent} event
 */
function handleSceneMove(event) {
    if (!sceneCanvas) return;
    const point = getScenePoint(sceneCanvas, event);
    let interactive = false;

    if (point) {
        if (pointInRect(point, bubbleCloseRect)) {
            interactive = true;
        } else if (canInteractWithClient() && pointInRect(point, clientHitRect)) {
            interactive = true;
        }
    }
    sceneCanvas.style.cursor = interactive ? 'pointer' : '';
}

// ============================================
// API PÚBLICA
// ============================================

/**
 * Inicia la entrada de un cliente.
 * @param {string} character
 * @param {{story?: string, task?: string}} [messages]
 */
export function startClientEntrance(character, messages = {}) {
    const data = CLIENT_DATA[character] || CLIENT_DATA['Marta (cuidadora)'];
    currentClient = { ...data, character };
    clientStory = cleanDialogue(messages.story);
    clientTask = cleanDialogue(messages.task);
    bubbleMode = 'alert';
    lastBubbleMode = 'story';
    bubbleCloseRect = null;
    clientHitRect = null;
    clientAnimProgress = 0;
    clientAnimState = 'entering';
    reactionTimer = 0;
    playClientEnter();
}

/**
 * Inicia la salida del cliente.
 */
export function startClientExit() {
    if (!currentClient) return;
    clientAnimState = 'exiting';
    clientHitRect = null;
    bubbleCloseRect = null;
    playClientExit();
}

/**
 * Reacción de éxito del cliente.
 */
export function startClientReaction() {
    if (!currentClient) return;
    clientAnimState = 'reacting';
    bubbleMode = 'reaction';
    bubbleCloseRect = null;
    reactionTimer = 1200;
}

/**
 * Limpia el cliente actual.
 */
export function clearClient() {
    currentClient = null;
    clientAnimState = 'idle';
    clientAnimProgress = 0;
    bubbleMode = 'none';
    lastBubbleMode = 'story';
    clientStory = '';
    clientTask = '';
    bubbleCloseRect = null;
    clientHitRect = null;
    reactionTimer = 0;
}

/**
 * Hace brillar la carpeta cuando se guarda una tarjeta.
 */
export function pulseFolder() {
    folderPulse = 1100;
}

/**
 * Cambia el modo de la escena.
 * @param {'idle'|'story'|'practice'|'success'} mode
 */
export function setSceneMode(mode) {
    sceneMode = mode;
}

/**
 * Obtiene el modo actual.
 * @returns {string}
 */
export function getSceneMode() {
    return sceneMode;
}

/**
 * Inicializa el canvas de la escena.
 * @param {HTMLCanvasElement} canvas
 */
export function initScene(canvas) {
    sceneCanvas = canvas;
    sceneCtx = canvas.getContext('2d');
    if (!sceneCtx) return;

    canvas.width = SCENE_W * SCALE;
    canvas.height = SCENE_H * SCALE;
    sceneCtx.imageSmoothingEnabled = false;
    sceneCtx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

    if (!sceneListenersBound) {
        canvas.addEventListener('click', handleSceneClick);
        canvas.addEventListener('mousemove', handleSceneMove);
        canvas.addEventListener('mouseleave', () => {
            if (sceneCanvas) sceneCanvas.style.cursor = '';
        });
        sceneListenersBound = true;
    }

    lastFrameTime = performance.now();
    cancelAnimationFrame(animationFrameId);
    animationFrameId = requestAnimationFrame(animate);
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
 * Reinicia la escena por completo.
 */
export function resetScene() {
    stopScene();
    sceneMode = 'idle';
    clearClient();
    folderPulse = 0;
    bubbleCloseRect = null;
    clientHitRect = null;
    if (sceneCtx) {
        sceneCtx.clearRect(0, 0, SCENE_W, SCENE_H);
    }
}
