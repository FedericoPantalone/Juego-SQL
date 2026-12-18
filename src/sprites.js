/**
 * Generador de sprites pixel art 64x64 para los gatos.
 * Sin assets externos: todo dibujado por código (SVG/Canvas).
 * Cada gato tiene rasgos únicos derivados de sus datos.
 * @module sprites
 */

// ============================================
// PALETAS POR COLOR DE PELAJE (4 tonos cada una)
// ============================================

/** @type {Record<string, [string, string, string, string]>} */
export const PALETTES = {
    negro:      ['#1a1a1a', '#2d2d2d', '#444444', '#666666'],
    naranja:    ['#e85d0c', '#f07a1a', '#ff9b42', '#ffbc7a'],
    blanco:     ['#e8e8e8', '#f0f0f0', '#f8f8f8', '#ffffff'],
    gris:       ['#5a5a5a', '#7a7a7a', '#9a9a9a', '#bababa'],
    atigrado:   ['#3d2b1f', '#5d4037', '#8d6e63', '#bc9c8a']
};

// ============================================
// RASGOS ÚNICOS POR GATO (definidos a mano para 10 gatos)
// ============================================

/** @type {Record<number, {
 *  eyeColor: string,
 *  eyeShape: 'round'|'almond'|'narrow',
 *  earNotch: boolean,
 *  whiskerStyle: 'straight'|'curved'|'short',
 *  pattern: 'solid'|'tabby'|'spots'|'tuxedo',
 *  tailCurve: 'up'|'down'|'straight'
 * }}> */
export const CAT_TRAITS = {
    1:  { eyeColor: '#ffd700', eyeShape: 'almond', earNotch: false, whiskerStyle: 'straight', pattern: 'solid',    tailCurve: 'up' },    // Luna - negro
    2:  { eyeColor: '#4ecdc4', eyeShape: 'round',  earNotch: true,  whiskerStyle: 'curved',  pattern: 'tabby',   tailCurve: 'straight' }, // Milo - naranja
    3:  { eyeColor: '#ff6b6b', eyeShape: 'round',  earNotch: false, whiskerStyle: 'straight', pattern: 'solid',    tailCurve: 'down' },   // Nube - blanco
    4:  { eyeColor: '#a8e6cf', eyeShape: 'almond', earNotch: true,  whiskerStyle: 'short',   pattern: 'tuxedo',   tailCurve: 'up' },     // Oreo - negro
    5:  { eyeColor: '#ffd93d', eyeShape: 'narrow', earNotch: false, whiskerStyle: 'curved',  pattern: 'solid',    tailCurve: 'straight' }, // Pelusa - gris
    6:  { eyeColor: '#ff6b9d', eyeShape: 'almond', earNotch: true,  whiskerStyle: 'straight', pattern: 'tabby',   tailCurve: 'down' },   // Rayo - atigrado
    7:  { eyeColor: '#c7ceea', eyeShape: 'narrow', earNotch: false, whiskerStyle: 'straight', pattern: 'solid',    tailCurve: 'up' },     // Sombra - negro
    8:  { eyeColor: '#87ceeb', eyeShape: 'round',  earNotch: false, whiskerStyle: 'curved',  pattern: 'spots',    tailCurve: 'straight' }, // Tigre - atigrado
    9:  { eyeColor: '#ffd700', eyeShape: 'almond', earNotch: true,  whiskerStyle: 'short',   pattern: 'solid',    tailCurve: 'up' },     // Vainilla - blanco
    10: { eyeColor: '#4ecdc4', eyeShape: 'round',  earNotch: false, whiskerStyle: 'straight', pattern: 'tabby',   tailCurve: 'down' }    // Zorro - naranja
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
    ctx.imageSmoothingEnabled = false; // Pixel perfect

    const scale = size / 64;
    const palette = PALETTES[cat.color] || PALETTES.gris;
    const traits = CAT_TRAITS[cat.id] || CAT_TRAITS[1];
    const [dark, mid, light, highlight] = palette;

    // Helper para dibujar píxeles escalados
    const px = (x, y, color, w = 1, h = 1) => {
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
    };

    // ===== CUERPO (centrado aprox en 32,42) =====
    // Torso
    for (let y = 30; y <= 50; y++) {
        const width = y < 38 ? 14 : (y < 44 ? 16 : 12);
        const startX = 32 - width / 2;
        for (let x = 0; x < width; x++) {
            const c = x < 2 || x >= width - 2 ? dark : (x < 4 || x >= width - 4 ? mid : light);
            px(startX + x, y, c);
        }
    }

    // Patrón atigrado/manchas
    if (traits.pattern === 'tabby') {
        for (let y = 32; y <= 48; y += 4) {
            for (let x = 26; x <= 38; x += 6) {
                px(x, y, dark);
                px(x + 1, y, dark);
            }
        }
    } else if (traits.pattern === 'spots') {
        px(28, 34, dark); px(29, 34, dark);
        px(36, 36, dark); px(37, 36, dark);
        px(27, 42, dark); px(28, 42, dark);
        px(37, 44, dark); px(38, 44, dark);
    } else if (traits.pattern === 'tuxedo') {
        // Pecho blanco
        for (let y = 32; y <= 42; y++) {
            for (let x = 30; x <= 34; x++) {
                px(x, y, highlight);
            }
        }
        // Patas blancas delanteras
        px(26, 48, highlight); px(27, 48, highlight);
        px(36, 48, highlight); px(37, 48, highlight);
    }

    // ===== CABEZA (centrada en 32,24) =====
    // Base cabeza
    for (let y = 14; y <= 30; y++) {
        const width = y < 20 ? 18 : 20;
        const startX = 32 - width / 2;
        for (let x = 0; x < width; x++) {
            const isEdge = x < 2 || x >= width - 2;
            px(startX + x, y, isEdge ? dark : mid);
        }
    }

    // Orejas (pegadas a la cabeza, con la punta hacia arriba)
    const earPink = '#ffb6c1';
    // Cada oreja es un triángulo: estrecha arriba (y=4) y ancha en la base (y=13)
    // La base toca la cabeza, que empieza en y=14.
    for (const earCenter of [26, 38]) {
        for (let h = 0; h < 10; h++) {
            const y = 4 + h;
            const w = 1 + Math.round((h * 5) / 9);
            const startX = earCenter - w / 2;
            for (let x = 0; x < w; x++) {
                const isEdge = x < 1 || x >= w - 1;
                const isInner = !isEdge && h >= 5 && h <= 8;
                px(startX + x, y, isEdge ? dark : (isInner ? earPink : mid));
            }
        }
    }
    // Muesca en oreja si corresponde
    if (traits.earNotch) {
        px(23, 11, dark); // izquierda
    }

    // Ojos
    const eyeY = traits.eyeShape === 'narrow' ? 20 : 19;
    const eyeH = traits.eyeShape === 'narrow' ? 2 : 3;
    // Ojo izquierdo
    for (let y = 0; y < eyeH; y++) {
        for (let x = 0; x < 4; x++) {
            px(23 + x, eyeY + y, x === 0 || x === 3 ? dark : traits.eyeColor);
        }
    }
    // Brillo ojo
    px(24, eyeY, '#ffffff');
    // Ojo derecho
    for (let y = 0; y < eyeH; y++) {
        for (let x = 0; x < 4; x++) {
            px(37 + x, eyeY + y, x === 0 || x === 3 ? dark : traits.eyeColor);
        }
    }
    px(38, eyeY, '#ffffff');

    // Hocico / nariz
    px(31, 24, '#ffb6c1'); px(32, 24, '#ffb6c1');
    px(31, 25, dark); px(32, 25, dark);
    // Bigotes: 3 líneas horizontales separadas a cada lado de la cara
    // (nunca un bloque lleno), con 2 px de aire entre línea y línea.
    const whiskerRows = [23, 26, 29];
    const whiskerLen = traits.whiskerStyle === 'short' ? 2 : 3;
    for (const wy of whiskerRows) {
        const curvedMid = traits.whiskerStyle === 'curved' && wy === 26;
        // En los curvados la línea central se desplaza un píxel hacia fuera
        const leftX = curvedMid ? 17 : 18;
        const rightX = curvedMid ? 44 : 43;
        px(leftX, wy, dark, whiskerLen, 1);
        px(rightX, wy, dark, whiskerLen, 1);
    }

    // ===== COLA ===== (gruesa y pegada al cuerpo, con contorno)
    // La base nace dentro del borde derecho del cuerpo y se curva hacia fuera.
    const tailPaths = {
        up: [[37, 46], [39, 46], [41, 45], [43, 44], [44, 42], [45, 40], [45, 38], [45, 36], [45, 34], [44, 32], [43, 31]],
        down: [[37, 47], [39, 48], [41, 49], [43, 50], [44, 52]],
        straight: [[37, 46], [39, 46], [41, 45], [43, 45], [45, 44], [47, 44], [49, 43]]
    };
    const tailPath = tailPaths[traits.tailCurve] || tailPaths.up;
    // Primero el contorno oscuro (3px), luego el relleno (2px) con degradado
    for (const [tx, ty] of tailPath) {
        px(tx - 1, ty - 1, dark, 3, 3);
    }
    tailPath.forEach(([tx, ty], idx) => {
        const ratio = idx / (tailPath.length - 1);
        const color = ratio < 0.4 ? mid : (ratio < 0.8 ? light : highlight);
        px(tx, ty, color, 2, 2);
    });

    // ===== SOMBRA BAJO EL GATO =====
    for (let x = 24; x <= 40; x++) {
        px(x, 54, 'rgba(0,0,0,0.15)');
    }

    // ===== COLAR SI ADOPTADO =====
    if (cat.adoptado) {
        // Collar
        for (let x = 26; x <= 38; x++) {
            px(x, 31, '#ffd700');
        }
        // Chapita
        px(31, 32, '#ffd700'); px(32, 32, '#ffd700');
        px(31, 33, '#e6c200'); px(32, 33, '#e6c200');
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

    // Cabeza
    for (let y = 4; y <= 10; y++) {
        for (let x = 10; x <= 22; x++) px(x, y, '#ffcc99');
    }
    // Ojos
    px(13, 7, '#333'); px(19, 7, '#333');
    // Cuerpo
    for (let y = 11; y <= 22; y++) {
        for (let x = 8; x <= 24; x++) px(x, y, '#4a90d9');
    }
    // Brazos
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

    // Techo
    for (let y = 2; y <= 8; y++) {
        const w = 16 - (y - 2) * 2;
        const sx = 8 + (y - 2);
        for (let x = 0; x < w; x++) px(sx + x, y, '#c0392b');
    }
    // Paredes
    for (let y = 9; y <= 22; y++) {
        for (let x = 6; x <= 26; x++) px(x, y, '#e67e22');
    }
    // Puerta
    for (let y = 16; y <= 22; y++) { px(14, y, '#8b4513'); px(15, y, '#8b4513'); }
    // Ventana
    for (let y = 11; y <= 14; y++) { px(8, y, '#87ceeb'); px(9, y, '#87ceeb'); }

    spriteCache.set(cacheKey, canvas);
    return canvas;
}

/**
 * Precalienta la caché generando todos los sprites de gatos.
 * Útil al arrancar para evitar lag en la primera vista.
 * @param {Array<{id:number, color:string, adoptado:number}>} cats
 * @param {number[]} [sizes=[64, 128]]
 */
export function warmupSpriteCache(cats, sizes = [64, 128]) {
    // Limpiar cache primero para forzar regeneración con nuevos cambios
    spriteCache.clear();
    for (const cat of cats) {
        for (const size of sizes) {
            generateCatSprite(cat, size);
        }
    }
}