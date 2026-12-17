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

import { playClientEnter, playClientExit } from './audio.js';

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
    hair: ['#4A3A34', '#8A5A3C', '#C9A88F', '#6B6480', '#2E2B3A'],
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

/** @type {string} */
let currentDialogue = '';

/** @type {number} */
let dialogueCharIndex = 0;

/** @type {number} */
let dialogueTimer = 0;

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
    const words = value.split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';

    for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
            lines.push(line);
            line = word;
            if (lines.length === maxLines) break;
        } else {
            line = test;
        }
    }

    if (lines.length < maxLines && line) lines.push(line);

    if (lines.length === maxLines) {
        const last = lines[maxLines - 1];
        if (ctx.measureText(last).width > maxWidth - 8) {
            lines[maxLines - 1] = last.slice(0, Math.max(0, last.length - 2)) + '..';
        }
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
    drawWallPhotos(ctx);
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

function drawWallPhotos(ctx) {
    const photos = [
        { x: 288, y: 26, color: C.rose },
        { x: 288, y: 54, color: C.blue },
        { x: 288, y: 82, color: C.mint }
    ];

    for (const photo of photos) {
        box(ctx, photo.x, photo.y, 22, 20, C.paper, C.ink, 1);
        px(ctx, photo.x + 3, photo.y + 3, 16, 11, photo.color);
        // Gatito
        px(ctx, photo.x + 7, photo.y + 6, 3, 3, C.ink);
        px(ctx, photo.x + 12, photo.y + 6, 3, 3, C.ink);
        px(ctx, photo.x + 8, photo.y + 5, 1, 1, C.ink);
        px(ctx, photo.x + 13, photo.y + 5, 1, 1, C.ink);
        px(ctx, photo.x + 9, photo.y + 10, 4, 1, C.inkSoft);
        px(ctx, photo.x + 5, photo.y + 15, 12, 2, C.paperDim);
    }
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

    // Cartelito de la carpeta
    px(ctx, 282, 147, 32, 12, C.paper);
    px(ctx, 282, 147, 32, 1, C.ink);
    px(ctx, 282, 158, 32, 1, C.ink);
    px(ctx, 282, 147, 1, 12, C.ink);
    px(ctx, 313, 147, 1, 12, C.ink);
    text(ctx, 'AYUDA', 298, 155, C.ink, 'bold 5px monospace', 'center');

    // Teclado
    px(ctx, 126, 132, 92, 13, C.monitorDark);
    px(ctx, 128, 134, 88, 9, C.monitor);
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 14; col++) {
            const keyColor = (row + col) % 3 === 0 ? C.lilac : C.paperDim;
            px(ctx, 130 + col * 6, 135 + row * 3, 4, 2, keyColor);
        }
    }

    // Ratón
    px(ctx, 226, 133, 10, 11, C.monitorDark);
    px(ctx, 228, 135, 6, 7, C.monitor);
    px(ctx, 230, 136, 2, 3, C.mint);

    // Taza de café
    px(ctx, 248, 133, 12, 10, C.paper);
    px(ctx, 249, 134, 10, 8, C.white);
    px(ctx, 260, 136, 3, 5, C.paper);
    px(ctx, 251, 137, 6, 2, C.counterDark);
    // Vapor
    px(ctx, 252, 128, 1, 3, C.paperDim);
    px(ctx, 256, 126, 1, 5, C.paperDim);

    // Gato dormido sobre el mostrador
    px(ctx, 64, 117, 20, 9, C.inkSoft);
    px(ctx, 66, 115, 6, 4, C.inkSoft);
    px(ctx, 76, 115, 6, 4, C.inkSoft);
    px(ctx, 65, 118, 18, 6, C.ink);
    px(ctx, 69, 120, 2, 1, C.gold);
    px(ctx, 77, 120, 2, 1, C.gold);
    px(ctx, 72, 123, 4, 1, C.paper);
    px(ctx, 82, 121, 6, 2, C.ink);
    px(ctx, 86, 119, 2, 2, C.ink);

    // Sombra bajo el monitor
    px(ctx, 92, 124, 182, 3, C.shadow);
}

// ============================================
// COMPUTADORA
// ============================================

function drawComputer(ctx) {
    // Sombra
    px(ctx, 94, 9, 190, 118, C.shadow);

    // Cuerpo del monitor
    box(ctx, 88, 6, 190, 118, C.monitor, C.monitorEdge, 2);
    px(ctx, 90, 8, 186, 3, C.monitorLight);
    px(ctx, 90, 121, 186, 2, C.monitorDark);

    // Marco de la pantalla
    box(ctx, 95, 15, 176, 98, C.screenDeep, C.monitorEdge, 2);
    px(ctx, 97, 17, 172, 94, C.screen);

    // Tornillos y luz de encendido
    px(ctx, 92, 10, 2, 2, C.monitorLight);
    px(ctx, 272, 10, 2, 2, C.monitorLight);
    px(ctx, 92, 119, 2, 2, C.monitorDark);
    px(ctx, 272, 119, 2, 2, C.monitorDark);
    px(ctx, 263, 118, 4, 2, C.mint);
    px(ctx, 264, 118, 2, 1, C.white);

    // Rejillas del lateral
    for (let i = 0; i < 4; i++) {
        px(ctx, 271, 28 + i * 4, 3, 1, C.monitorDark);
        px(ctx, 271, 28 + i * 4, 2, 1, C.monitorLight);
    }

    // Pie y base
    px(ctx, 158, 124, 50, 5, C.monitorDark);
    px(ctx, 148, 129, 70, 4, C.monitor);
    px(ctx, 150, 131, 66, 2, C.monitorLight);

    drawScreenContent(ctx);

    // Gatito acostado encima del monitor
    drawMonitorCat(ctx);
}

function drawScreenContent(ctx) {
    const x = 97;
    const y = 17;

    // Fondo y barra superior
    px(ctx, x, y, 172, 94, C.screen);
    px(ctx, x, y, 172, 7, '#302B40');
    px(ctx, x + 3, y + 2, 2, 2, C.rose);
    px(ctx, x + 6, y + 2, 2, 2, C.gold);
    px(ctx, x + 9, y + 2, 2, 2, C.mint);

    // Ventana de terminal
    box(ctx, x + 6, y + 12, 160, 74, C.screenDeep, C.screenLine, 1);
    px(ctx, x + 7, y + 13, 158, 6, C.lilac);
    text(ctx, 'sql_quest.exe', x + 11, y + 18, C.ink, 'bold 5px monospace');

    // Renglones de código
    const lines = [
        { color: C.rose, width: 22, y: 26 },
        { color: C.blue, width: 42, y: 32 },
        { color: C.mint, width: 34, y: 38 },
        { color: C.gold, width: 50, y: 44 },
        { color: C.lilac, width: 28, y: 50 }
    ];
    for (const line of lines) {
        px(ctx, x + 11, y + line.y, 10, 3, line.color);
        px(ctx, x + 24, y + line.y, line.width, 2, C.screenLine);
    }

    // Gatito de fondo de pantalla
    px(ctx, x + 118, y + 42, 26, 20, C.inkSoft);
    px(ctx, x + 121, y + 38, 7, 6, C.inkSoft);
    px(ctx, x + 134, y + 38, 7, 6, C.inkSoft);
    px(ctx, x + 120, y + 43, 22, 16, C.ink);
    px(ctx, x + 124, y + 48, 3, 3, C.gold);
    px(ctx, x + 134, y + 48, 3, 3, C.gold);
    px(ctx, x + 129, y + 53, 4, 1, C.paper);
    px(ctx, x + 128, y + 46, 2, 2, C.rose);
    px(ctx, x + 135, y + 46, 2, 2, C.rose);
    // Cola
    px(ctx, x + 143, y + 54, 6, 2, C.ink);
    px(ctx, x + 148, y + 51, 2, 4, C.ink);

    // Cursor parpadeante
    if (cursorVisible) {
        px(ctx, x + 11, y + 58, 5, 2, C.mint);
    }

    // Brillo de pantalla
    px(ctx, x + 8, y + 14, 1, 70, 'rgba(255,255,255,0.08)');
    px(ctx, x + 8, y + 14, 156, 1, 'rgba(255,255,255,0.08)');
}

function drawMonitorCat(ctx) {
    // Gato pan de molde sobre el monitor
    px(ctx, 113, 0, 30, 8, C.inkSoft);
    px(ctx, 115, -2, 6, 4, C.inkSoft);
    px(ctx, 133, -2, 6, 4, C.inkSoft);
    px(ctx, 114, 1, 28, 6, C.ink);
    px(ctx, 118, 2, 2, 1, C.gold);
    px(ctx, 127, 2, 2, 1, C.gold);
    px(ctx, 122, 4, 4, 1, C.paper);
    // Cola colgando
    px(ctx, 141, 3, 3, 2, C.ink);
    px(ctx, 143, 5, 2, 5, C.ink);
    px(ctx, 142, 9, 2, 2, C.inkSoft);
    // Patitas
    px(ctx, 118, 6, 3, 2, C.inkSoft);
    px(ctx, 130, 6, 3, 2, C.inkSoft);
}

// ============================================
// CARPETA DEL JUEGO
// ============================================

function drawFolder(ctx) {
    const x = 284;
    const y = 100;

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

function drawClient(ctx, client, progress, state) {
    const homeX = 10;
    const clientX = -56 + (homeX + 56) * progress;
    const bob = state === 'entering' || state === 'exiting'
        ? Math.sin(performance.now() / 110) * 1.5
        : 0;
    const reactionBounce = state === 'reacting'
        ? Math.sin(reactionTimer / 60) * 2
        : 0;
    const baseY = 96 + bob + reactionBounce;

    const shirt = C.shirts[client.shirt % C.shirts.length];
    const hair = C.hair[client.hair % C.hair.length];
    const skin = C.skin[client.skin % C.skin.length];

    // Piernas (quedan ocultas por el mostrador)
    px(ctx, clientX + 9, baseY + 30, 7, 24, C.pants);
    px(ctx, clientX + 20, baseY + 30, 7, 24, C.pants);
    px(ctx, clientX + 7, baseY + 52, 11, 3, C.ink);
    px(ctx, clientX + 19, baseY + 52, 11, 3, C.ink);

    // Torso
    px(ctx, clientX + 5, baseY + 10, 26, 22, shirt);
    px(ctx, clientX + 5, baseY + 10, 26, 2, C.paperDim);
    px(ctx, clientX + 7, baseY + 13, 22, 1, C.shadowSoft);

    // Cuello y cabeza
    px(ctx, clientX + 11, baseY + 7, 14, 4, skin);
    px(ctx, clientX + 6, baseY - 14, 24, 22, skin);
    px(ctx, clientX + 6, baseY - 14, 24, 2, C.shadowSoft);

    // Pelo
    px(ctx, clientX + 5, baseY - 16, 26, 7, hair);
    px(ctx, clientX + 5, baseY - 16, 3, 13, hair);
    px(ctx, clientX + 28, baseY - 16, 3, 13, hair);
    if (client.hair === 2) {
        px(ctx, clientX + 3, baseY - 12, 3, 17, hair);
        px(ctx, clientX + 30, baseY - 12, 3, 17, hair);
    }
    if (client.hair === 4) {
        px(ctx, clientX + 4, baseY - 18, 28, 4, hair);
        px(ctx, clientX + 3, baseY - 15, 3, 6, hair);
    }

    // Ojos
    if (clientBlinking) {
        px(ctx, clientX + 11, baseY - 5, 3, 1, C.ink);
        px(ctx, clientX + 20, baseY - 5, 3, 1, C.ink);
    } else {
        px(ctx, clientX + 11, baseY - 6, 3, 3, C.ink);
        px(ctx, clientX + 20, baseY - 6, 3, 3, C.ink);
        px(ctx, clientX + 12, baseY - 6, 1, 1, C.white);
        px(ctx, clientX + 21, baseY - 6, 1, 1, C.white);
    }

    // Mejillas y boca
    px(ctx, clientX + 8, baseY - 1, 3, 2, C.rose);
    px(ctx, clientX + 25, baseY - 1, 3, 2, C.rose);
    px(ctx, clientX + 15, baseY + 1, 6, 1, C.inkSoft);
    px(ctx, clientX + 17, baseY + 2, 2, 1, C.roseDark);

    // Brazos
    px(ctx, clientX + 2, baseY + 13, 5, 17, skin);
    px(ctx, clientX + 29, baseY + 13, 5, 17, skin);
    px(ctx, clientX + 2, baseY + 28, 5, 3, skin);
    px(ctx, clientX + 29, baseY + 28, 5, 3, skin);

    // Accesorios
    if (client.accessory === 'clipboard') {
        px(ctx, clientX + 1, baseY + 18, 10, 14, C.paper);
        px(ctx, clientX + 1, baseY + 18, 10, 1, C.ink);
        px(ctx, clientX + 1, baseY + 31, 10, 1, C.ink);
        px(ctx, clientX + 1, baseY + 18, 1, 14, C.ink);
        px(ctx, clientX + 10, baseY + 18, 1, 14, C.ink);
        px(ctx, clientX + 3, baseY + 21, 6, 1, C.blueDark);
        px(ctx, clientX + 3, baseY + 24, 5, 1, C.inkSoft);
        px(ctx, clientX + 3, baseY + 27, 6, 1, C.inkSoft);
    } else if (client.accessory === 'folder') {
        px(ctx, clientX + 1, baseY + 20, 11, 11, C.gold);
        px(ctx, clientX + 1, baseY + 20, 11, 1, C.ink);
        px(ctx, clientX + 1, baseY + 30, 11, 1, C.ink);
        px(ctx, clientX + 1, baseY + 20, 1, 11, C.ink);
        px(ctx, clientX + 11, baseY + 20, 1, 11, C.ink);
        px(ctx, clientX + 3, baseY + 23, 7, 1, C.roseDark);
    } else if (client.accessory === 'tie') {
        px(ctx, clientX + 15, baseY + 11, 5, 12, C.roseDark);
        px(ctx, clientX + 16, baseY + 10, 3, 3, C.rose);
        px(ctx, clientX + 16, baseY + 22, 3, 2, C.roseDark);
    } else if (client.accessory === 'badge') {
        px(ctx, clientX + 21, baseY + 14, 7, 5, C.paper);
        px(ctx, clientX + 22, baseY + 15, 5, 1, C.blueDark);
        px(ctx, clientX + 22, baseY + 17, 3, 1, C.inkSoft);
    }

    // Reacción: corazoncitos
    if (state === 'reacting' && reactionTimer > 0) {
        const heartY = baseY - 28 - Math.floor((1200 - reactionTimer) / 90);
        drawHeart(ctx, clientX + 4, heartY, C.rose);
        drawHeart(ctx, clientX + 30, heartY + 8, C.roseDark);
        drawHeart(ctx, clientX + 18, heartY - 8, C.gold);
    }
}

/**
 * Dibuja la burbuja de diálogo por delante del mostrador y del monitor.
 * Se llama después de dibujar la computadora para que nunca quede tapada.
 * @param {CanvasRenderingContext2D} ctx
 */
function drawClientBubble(ctx) {
    if (!currentClient) return;
    if (clientAnimState !== 'idle' && clientAnimState !== 'reacting') return;
    if (!currentDialogue || sceneMode === 'practice') return;
    drawSpeechBubble(ctx, 5, 30, currentDialogue, currentClient.name);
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

function drawSpeechBubble(ctx, x, y, value, name) {
    const font = '6px monospace';
    const maxTextWidth = 122;
    const lines = wrapLines(ctx, value, maxTextWidth, font, 4);
    ctx.font = font;
    const textWidth = Math.max(...lines.map(line => ctx.measureText(line).width), 40);
    const bubbleW = Math.min(Math.ceil(textWidth) + 12, SCENE_W - x - 4);
    const bubbleH = lines.length * 9 + 10;

    // Etiqueta con el nombre
    const nameWidth = Math.max(28, name.length * 5 + 8);
    px(ctx, x + 3, y - 9, nameWidth, 8, C.roseDark);
    px(ctx, x + 3, y - 9, nameWidth, 1, C.ink);
    px(ctx, x + 3, y - 2, nameWidth, 1, C.ink);
    px(ctx, x + 3, y - 9, 1, 8, C.ink);
    px(ctx, x + nameWidth + 2, y - 9, 1, 8, C.ink);
    text(ctx, name, x + 7, y - 3, C.ink, 'bold 5px monospace');

    // Sombra
    px(ctx, x + 2, y + 2, bubbleW, bubbleH, C.shadowSoft);

    // Cuerpo
    px(ctx, x, y, bubbleW, bubbleH, C.ink);
    px(ctx, x + 2, y + 2, bubbleW - 4, bubbleH - 4, C.paper);
    px(ctx, x + 2, y + 2, bubbleW - 4, 2, C.white);

    // Cola
    px(ctx, x + 10, y + bubbleH, 8, 2, C.ink);
    px(ctx, x + 12, y + bubbleH + 2, 5, 2, C.ink);
    px(ctx, x + 14, y + bubbleH + 4, 2, 2, C.ink);
    px(ctx, x + 12, y + bubbleH, 5, 1, C.paper);

    // Texto
    for (let i = 0; i < lines.length; i++) {
        text(ctx, lines[i], x + 6, y + 11 + i * 9, C.ink, font);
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
    ctx.strokeRect(93, 13, 180, 102);

    ctx.strokeStyle = `rgba(201, 182, 228, ${alpha * 0.7})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(90, 10, 186, 108);

    // Chispitas en las esquinas de la pantalla
    if (pulse > 0.7) {
        px(ctx, 92, 12, 3, 3, C.white);
        px(ctx, 271, 12, 3, 3, C.white);
        px(ctx, 92, 112, 3, 3, C.white);
        px(ctx, 271, 112, 3, 3, C.white);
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
            dialogueTimer = 0;
            dialogueCharIndex = 0;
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

    if (dialogueCharIndex < currentDialogue.length) {
        dialogueTimer += dt;
        if (dialogueTimer > 26) {
            dialogueTimer = 0;
            dialogueCharIndex++;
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
    drawFolder(ctx);
    drawPracticeGlow(ctx);
    drawClientBubble(ctx);
    drawAmbient(ctx);

    animationFrameId = requestAnimationFrame(animate);
}

// ============================================
// API PÚBLICA
// ============================================

/**
 * Inicia la entrada de un cliente.
 * @param {string} character
 * @param {string} dialogue
 */
export function startClientEntrance(character, dialogue) {
    const data = CLIENT_DATA[character] || CLIENT_DATA['Marta (cuidadora)'];
    currentClient = { ...data, character };
    currentDialogue = dialogue || '';
    clientAnimProgress = 0;
    clientAnimState = 'entering';
    dialogueCharIndex = 0;
    dialogueTimer = 0;
    reactionTimer = 0;
    playClientEnter();
}

/**
 * Inicia la salida del cliente.
 */
export function startClientExit() {
    if (!currentClient) return;
    clientAnimState = 'exiting';
    playClientExit();
}

/**
 * Reacción de éxito del cliente.
 */
export function startClientReaction() {
    if (!currentClient) return;
    clientAnimState = 'reacting';
    currentDialogue = '¡Gracias!';
    dialogueCharIndex = 0;
    dialogueTimer = 0;
    reactionTimer = 1200;
}

/**
 * Limpia el cliente actual.
 */
export function clearClient() {
    currentClient = null;
    clientAnimState = 'idle';
    clientAnimProgress = 0;
    currentDialogue = '';
    dialogueCharIndex = 0;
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
    if (sceneCtx) {
        sceneCtx.clearRect(0, 0, SCENE_W, SCENE_H);
    }
}
