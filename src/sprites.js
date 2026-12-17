/**
 * Generador de sprites pixel art 64x64 para los gatos.
 * Sin assets externos: todo dibujado por código (Canvas).
 * Cada gato tiene rasgos únicos derivados de sus datos.
 * @module sprites
 */

// ============================================
// PALETAS POR COLOR DE PELAJE (4 tonos cada una)
// ============================================

/** @type {Record<string, [string, string, string, string]>} */
export const PALETTES = {
    negro:      ['#151515', '#2b2b2b', '#454545', '#6b6b6b'],
    naranja:    ['#7a3200', '#c9520a', '#ef7d22', '#ffad5c'],
    blanco:     ['#9a9a9a', '#d0d0d0', '#eeeeee', '#ffffff'],
    gris:       ['#333333', '#5b5b5b', '#8a8a8a', '#b4b4b4'],
    atigrado:   ['#241a12', '#4a3423', '#7a5a3c', '#a88660']
};

// ============================================
// RASGOS ÚNICOS POR GATO (10 gatos)
// ============================================

/** @type {Record<number, {
 *  eyeColor: string,
 *  pattern: 'solid'|'tabby'|'spots'|'tuxedo',
 *  earNotch: boolean,
 *  tailCurve: 'up'|'down'|'straight'
 * }}> */
export const CAT_TRAITS = {
    1:  { eyeColor: '#ffd34d', pattern: 'solid',    earNotch: false, tailCurve: 'up'    }, // Luna - negro
    2:  { eyeColor: '#3ec6b8', pattern: 'tabby',    earNotch: true,  tailCurve: 'straight' }, // Milo - naranja
    3:  { eyeColor: '#e05a5a', pattern: 'solid',    earNotch: false, tailCurve: 'down'  }, // Nube - blanco
    4:  { eyeColor: '#8fd6b4', pattern: 'tuxedo',   earNotch: true,  tailCurve: 'up'    }, // Oreo - negro
    5:  { eyeColor: '#ffd93d', pattern: 'solid',    earNotch: false, tailCurve: 'straight' }, // Pelusa - gris
    6:  { eyeColor: '#ff6b9d', pattern: 'tabby',    earNotch: true,  tailCurve: 'down'  }, // Rayo - atigrado
    7:  { eyeColor: '#a8b4e8', pattern: 'solid',    earNotch: false, tailCurve: 'up'    }, // Sombra - negro
    8:  { eyeColor: '#5fb8ea', pattern: 'spots',    earNotch: false, tailCurve: 'straight' }, // Tigre - atigrado
    9:  { eyeColor: '#ffd34d', pattern: 'solid',    earNotch: true,  tailCurve: 'up'    }, // Vainilla - blanco
    10: { eyeColor: '#3ec6b8', pattern: 'tabby',    earNotch: false, tailCurve: 'down'  }  // Zorro - naranja
};

// ============================================
// CACHÉ DE SPRITES GENERADOS
// ============================================

/** @type {Map<string, HTMLCanvasElement>} */
const spriteCache = new Map();

/**
 * Genera un sprite 64x64 para un gato.
 * @param {Object} cat - Objeto gato con {id, color, adoptado}
 * @param {number} [size=64] - Tamaño en píxeles (64, 128, 256...)
 * @returns {HTMLCanvasElement}
 */
export function generateCatSprite(cat, size = 64) {
    const cacheKey = `${cat.id}-${cat.color}-${cat.adoptado}-${size}`;
    if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const scale = size / 64;
    const palette = PALETTES[cat.color] || PALETTES.gris;
    const traits = CAT_TRAITS[cat.id] || CAT_TRAITS[1];
    const [dark, mid, light, highlight] = palette;

    const px = (x, y, w, h, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    };

    // ===== COLA CONECTADA AL CUERPO =====
    let tailPoints;
    if (traits.tailCurve === 'up') {
        tailPoints = [[39,50],[40,50],[41,49],[42,48],[43,47],[44,46],[45,45],[46,44],[47,43],[47,42]];
    } else if (traits.tailCurve === 'down') {
        tailPoints = [[39,50],[40,51],[41,52],[42,53],[43,54],[44,55],[45,56],[46,56]];
    } else {
        tailPoints = [[39,50],[40,50],[41,50],[42,50],[43,50],[44,50],[45,49],[46,49]];
    }
    for (const [x, y] of tailPoints) px(x, y, 3, 3, mid);
    const [lx, ly] = tailPoints[tailPoints.length - 1];
    px(lx, ly, 3, 3, light);

    // ===== CUERPO SENTADO =====
    for (let y = 33; y <= 55; y++) {
        const w = y < 39 ? 12 : (y < 47 ? 18 : (y < 52 ? 16 : 10));
        const sx = 32 - w / 2;
        for (let x = 0; x < w; x++) {
            const col = (x === 0 || x === w - 1) ? dark : (x < 3 ? mid : (x > 5 && x < w - 4 ? light : mid));
            px(sx + x, y, 1, 1, col);
        }
    }

    // Patrón de pecho / tuxedo
    if (traits.pattern === 'tuxedo' || traits.pattern === 'solid') {
        for (let y = 38; y <= 46; y++) {
            for (let x = 29; x <= 35; x++) px(x, y, 1, 1, highlight);
        }
    }
    // Rayas atigrado
    if (traits.pattern === 'tabby') {
        for (const y of [39, 43, 47]) {
            px(26, y, 3, 2, dark);
            px(35, y, 3, 2, dark);
        }
    }
    // Manchas
    if (traits.pattern === 'spots') {
        for (const [x, y] of [[27, 39], [36, 42], [28, 47], [35, 49]]) px(x, y, 2, 2, dark);
    }

    // Patas delanteras
    px(26, 52, 4, 3, light);
    px(34, 52, 4, 3, light);
    px(26, 54, 4, 1, dark);
    px(34, 54, 4, 1, dark);

    // ===== OREJAS PEQUEÑAS PEGADAS A LA CABEZA =====
    function drawEar(cx) {
        for (let h = 0; h < 6; h++) {
            const y = 10 + h;
            const w = 2 + h * 1.3;
            const sx = cx - w / 2;
            for (let x = 0; x < w; x++) {
                px(sx + x, y, 1, 1, (x < 1 || x > w - 2) ? dark : mid);
            }
        }
        // Interior rosa
        for (let h = 2; h < 5; h++) {
            const y = 10 + h;
            const w = 1 + (h - 1) * 0.7;
            const sx = cx - w / 2;
            for (let x = 0; x < w; x++) px(sx + x, y, 1, 1, '#ff9eb5');
        }
    }
    drawEar(22);
    drawEar(42);
    if (traits.earNotch) {
        px(19, 11, 2, 2, dark);
        px(43, 11, 2, 2, dark);
    }

    // ===== CABEZA REDONDEADA =====
    const headWidths = [14, 18, 21, 23, 25, 26, 26, 26, 26, 26, 26, 25, 24, 22, 19, 15, 11, 9, 7, 6, 5];
    for (let i = 0; i < headWidths.length; i++) {
        const y = 13 + i;
        const w = headWidths[i];
        const sx = 32 - w / 2;
        for (let x = 0; x < w; x++) {
            const col = (x === 0 || x === w - 1) ? dark : (x < 3 ? mid : (x > 4 && x < w - 4 ? light : mid));
            px(sx + x, y, 1, 1, col);
        }
    }

    // Marcas de frente (tabby)
    if (traits.pattern === 'tabby') {
        for (const [x, y] of [[27, 14], [28, 15], [29, 14], [32, 13], [35, 14], [36, 15], [37, 14]]) {
            px(x, y, 1, 2, dark);
        }
    }

    // ===== OJOS =====
    function drawEye(x) {
        px(x, 21, 6, 5, '#f7f7f7');         // blanco
        px(x + 1, 21, 4, 5, traits.eyeColor); // iris
        px(x + 2, 21, 2, 5, '#141414');     // pupila
        px(x + 2, 21, 1, 1, '#ffffff');     // brillo
        // párpados
        px(x, 21, 6, 1, dark);
        px(x, 25, 6, 1, dark);
        px(x, 21, 1, 5, dark);
        px(x + 5, 21, 1, 5, dark);
    }
    drawEye(22);
    drawEye(36);

    // ===== HOCICO Y NARIZ =====
    px(30, 27, 5, 3, '#e7a3ad');  // hocico
    px(31, 27, 3, 2, '#c96073');  // nariz
    px(29, 29, 3, 2, highlight);  // bigotera izq
    px(33, 29, 3, 2, highlight);  // bigotera der
    px(31, 30, 1, 2, dark);       // línea central
    px(32, 31, 2, 1, dark);
    px(33, 30, 1, 2, dark);

    // ===== BIGOTES CORTOS DENTRO DE LA CARA =====
    for (const y of [29, 31, 33]) {
        px(22, y, 5, 1, dark);  // izq
        px(37, y, 5, 1, dark);  // der
    }

    // ===== COLAR SI ADOPTADO =====
    if (cat.adoptado) {
        px(25, 34, 14, 2, '#ffcf3f');
        px(30, 35, 4, 4, '#ffd900');
        px(31, 36, 2, 2, '#b8860b');
    }

    spriteCache.set(cacheKey, canvas);
    return canvas;
}

/**
 * Devuelve el sprite como data URL (para usar en <img>).
 * @param {Object} cat
 * @param {number} [size=64]
 * @returns {string}
 */
export function getCatSpriteDataURL(cat, size = 64) {
    const canvas = generateCatSprite(cat, size);
    return canvas.toDataURL('image/png');
}

/**
 * Dibuja el sprite directamente en un canvas existente.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} cat
 * @param {number} x
 * @param {number} y
 * @param {number} [size=64]
 */
export function drawCatSprite(ctx, cat, x, y, size = 64) {
    const canvas = generateCatSprite(cat, size);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(canvas, x, y, size, size);
}

/**
 * Genera icono simple para dueños (personita 32x32).
 * @param {number} duenoId
 * @param {number} [size=32]
 * @returns {HTMLCanvasElement}
 */
export function generateDuenoSprite(duenoId, size = 32) {
    const cacheKey = `dueno-${duenoId}-${size}`;
    if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const scale = size / 32;

    const px = (x, y, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(x * scale, y * scale, scale, scale);
    };

    for (let y = 4; y <= 10; y++) for (let x = 10; x <= 22; x++) px(x, y, '#ffcc99');
    px(13, 7, '#333'); px(19, 7, '#333');
    for (let y = 11; y <= 22; y++) for (let x = 8; x <= 24; x++) px(x, y, '#4a90d9');
    for (let y = 12; y <= 18; y++) { px(6, y, '#ffcc99'); px(26, y, '#ffcc99'); }

    spriteCache.set(cacheKey, canvas);
    return canvas;
}

/**
 * Genera icono para adopción (casita 32x32).
 * @param {number} [size=32]
 * @returns {HTMLCanvasElement}
 */
export function generateAdoptionSprite(size = 32) {
    const cacheKey = `adoption-${size}`;
    if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const scale = size / 32;

    const px = (x, y, c) => {
        ctx.fillStyle = c;
        ctx.fillRect(x * scale, y * scale, scale, scale);
    };

    for (let y = 2; y <= 8; y++) {
        const w = 16 - (y - 2) * 2;
        const sx = 8 + (y - 2);
        for (let x = 0; x < w; x++) px(sx + x, y, '#c0392b');
    }
    for (let y = 9; y <= 22; y++) for (let x = 6; x <= 26; x++) px(x, y, '#e67e22');
    for (let y = 16; y <= 22; y++) { px(14, y, '#8b4513'); px(15, y, '#8b4513'); }
    for (let y = 11; y <= 14; y++) { px(8, y, '#87ceeb'); px(9, y, '#87ceeb'); }

    spriteCache.set(cacheKey, canvas);
    return canvas;
}

/**
 * Precalienta la caché generando todos los sprites de gatos.
 * @param {Array<{id:number, color:string, adoptado:number}>} cats
 * @param {number[]} [sizes=[64, 128]]
 */
export function warmupSpriteCache(cats, sizes = [64, 128]) {
    for (const cat of cats) {
        for (const size of sizes) {
            generateCatSprite(cat, size);
        }
    }
}