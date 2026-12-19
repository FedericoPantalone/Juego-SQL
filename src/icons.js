/**
 * Generador de iconos pixel art para la interfaz.
 * Misma estética que los gatos: canvas sin suavizado, paleta de 4 tonos.
 * Sin emojis, sin assets externos.
 * @module icons
 */

// ============================================
// PALETA UI (4 tonos)
// ============================================

/** @type {[string, string, string, string]} */
const UI_PALETTE = ['#2E2B3A', '#4A4358', '#8A7FA0', '#C9B6E4'];

/** @type {Map<string, HTMLCanvasElement>} */
const iconCache = new Map();

/**
 * Dibuja un rectángulo escalado.
 */
function px(ctx, x, y, w, h, color, scale) {
    ctx.fillStyle = color;
    ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
}

/**
 * Genera un icono por nombre.
 * @param {string} name - Nombre del icono
 * @param {number} [size=24] - Tamaño en píxeles
 * @returns {HTMLCanvasElement}
 */
export function generateIcon(name, size = 24) {
    const cacheKey = `${name}-${size}`;
    if (iconCache.has(cacheKey)) return iconCache.get(cacheKey);

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const scale = size / 24;
    const [dark, mid, light, highlight] = UI_PALETTE;

    switch (name) {
        case 'cat': {
            // Gato genérico para pestañas
            // Orejas
            px(ctx, 5, 2, 4, 4, dark, scale);
            px(ctx, 15, 2, 4, 4, dark, scale);
            px(ctx, 6, 3, 2, 2, mid, scale);
            px(ctx, 16, 3, 2, 2, mid, scale);
            // Cabeza
            for (let y = 6; y <= 14; y++) {
                const w = y < 10 ? 14 : 16;
                const sx = 12 - w / 2;
                for (let x = 0; x < w; x++) {
                    const col = (x === 0 || x === w - 1) ? dark : mid;
                    px(ctx, sx + x, y, 1, 1, col, scale);
                }
            }
            // Ojos
            px(ctx, 8, 8, 2, 2, highlight, scale);
            px(ctx, 14, 8, 2, 2, highlight, scale);
            px(ctx, 8, 8, 1, 1, dark, scale);
            px(ctx, 14, 8, 1, 1, dark, scale);
            // Bigotes
            px(ctx, 4, 10, 3, 1, dark, scale);
            px(ctx, 17, 10, 3, 1, dark, scale);
            px(ctx, 4, 11, 3, 1, dark, scale);
            px(ctx, 17, 11, 3, 1, dark, scale);
            break;
        }
        case 'cat-filled': {
            // Gato relleno para dificultad seleccionada
            px(ctx, 5, 2, 4, 4, dark, scale);
            px(ctx, 15, 2, 4, 4, dark, scale);
            for (let y = 6; y <= 14; y++) {
                const w = y < 10 ? 14 : 16;
                const sx = 12 - w / 2;
                for (let x = 0; x < w; x++) {
                    const col = (x === 0 || x === w - 1) ? dark : mid;
                    px(ctx, sx + x, y, 1, 1, col, scale);
                }
            }
            px(ctx, 8, 8, 2, 2, highlight, scale);
            px(ctx, 14, 8, 2, 2, highlight, scale);
            px(ctx, 8, 8, 1, 1, dark, scale);
            px(ctx, 14, 8, 1, 1, dark, scale);
            px(ctx, 4, 10, 3, 1, dark, scale);
            px(ctx, 17, 10, 3, 1, dark, scale);
            px(ctx, 4, 11, 3, 1, dark, scale);
            px(ctx, 17, 11, 3, 1, dark, scale);
            break;
        }
        case 'book': {
            // Libro/BD
            px(ctx, 4, 3, 16, 18, dark, scale);
            px(ctx, 5, 4, 14, 16, mid, scale);
            px(ctx, 6, 5, 12, 14, light, scale);
            // líneas de texto
            for (let y of [7, 9, 11, 13]) {
                px(ctx, 7, y, 10, 1, dark, scale);
            }
            break;
        }
        case 'lock': {
            // Candado
            // arco
            for (let x = 7; x <= 16; x++) px(ctx, x, 4, 1, 1, dark, scale);
            for (let x = 7; x <= 16; x++) px(ctx, x, 5, 1, 1, mid, scale);
            // cuerpo
            for (let y = 6; y <= 16; y++) {
                for (let x = 6; x <= 17; x++) {
                    const col = (x === 6 || x === 17 || y === 16) ? dark : mid;
                    px(ctx, x, y, 1, 1, col, scale);
                }
            }
            // cerradura
            px(ctx, 10, 9, 4, 3, light, scale);
            px(ctx, 11, 9, 2, 1, dark, scale);
            px(ctx, 11, 11, 2, 1, dark, scale);
            break;
        }
        case 'bulb': {
            // Bombilla (pista)
            // filamento
            px(ctx, 11, 8, 2, 1, highlight, scale);
            px(ctx, 10, 9, 4, 1, highlight, scale);
            px(ctx, 11, 10, 2, 1, highlight, scale);
            // bombilla
            for (let y = 5; y <= 11; y++) {
                const w = y < 8 ? 6 : 4;
                const sx = 12 - w / 2;
                for (let x = 0; x < w; x++) {
                    const col = (x === 0 || x === w - 1) ? dark : (y < 8 ? mid : light);
                    px(ctx, sx + x, y, 1, 1, col, scale);
                }
            }
            // base
            px(ctx, 10, 12, 4, 1, dark, scale);
            px(ctx, 11, 13, 2, 1, mid, scale);
            break;
        }
        case 'eye': {
            // Ojo (ver solución)
            // ojo
            for (let y = 5; y <= 13; y++) {
                const w = y < 9 ? 14 : (y < 11 ? 12 : 10);
                const sx = 12 - w / 2;
                for (let x = 0; x < w; x++) {
                    const col = (x === 0 || x === w - 1) ? dark : (y < 11 ? mid : light);
                    px(ctx, sx + x, y, 1, 1, col, scale);
                }
            }
            // iris
            px(ctx, 8, 7, 4, 4, mid, scale);
            px(ctx, 9, 8, 2, 2, dark, scale);
            px(ctx, 9, 8, 1, 1, highlight, scale);
            break;
        }
        case 'check': {
            // Check (resuelto)
            px(ctx, 8, 13, 2, 2, mid, scale);
            px(ctx, 10, 11, 2, 2, mid, scale);
            px(ctx, 12, 9, 2, 2, mid, scale);
            px(ctx, 14, 7, 2, 2, mid, scale);
            px(ctx, 16, 9, 2, 2, mid, scale);
            px(ctx, 18, 11, 2, 2, mid, scale);
            break;
        }
        case 'cross': {
            // Cruz (error)
            for (let i = 0; i < 4; i++) {
                px(ctx, 6 + i * 3, 6 + i * 3, 3, 3, dark, scale);
                px(ctx, 18 - i * 3, 6 + i * 3, 3, 3, dark, scale);
            }
            break;
        }
        case 'shelter-logo': {
            // Logo CODE SHELTER: símbolo de base de datos con ojos grandes y cola de mascota
            const lc = {
                k: '#231F20', // contorno tinta
                c: '#F4EBD9', // crema (disco superior)
                d: '#DFD0B8', // crema oscuro (disco medio / cara)
                t: '#D96B43', // terracota (disco inferior y cola)
                T: '#EE9A6C', // terracota clara (brillo de la cola)
                w: '#FFF9EE', // blanco cálido de los ojos
                i: '#3A2E2B', // pupila/iris
                p: '#E8A08A'  // mejillas rosadas
            };
            const logo = Array.from({ length: 24 }, () => Array(24).fill(''));
            const solid = Array.from({ length: 24 }, () => Array(24).fill(false));
            const markSolid = (x, y) => {
                if (x >= 0 && x < 24 && y >= 0 && y < 24) solid[y][x] = true;
            };

            // Cuerpo cilíndrico de base de datos (3 discos apilados)
            const bodyRows = [
                [2, 6, 13], [3, 4, 15], [4, 3, 16],
                [17, 4, 15], [18, 5, 14], [19, 6, 13]
            ];
            for (let y = 5; y <= 16; y++) bodyRows.push([y, 3, 16]);

            // Cola curva de mascota saliendo del lado derecho del cuerpo
            const tailRows = [
                [15, 17, 19], [16, 17, 20], [14, 18, 20],
                [13, 19, 21], [12, 19, 22], [11, 20, 22],
                [10, 20, 22], [9, 19, 21], [8, 19, 20]
            ];
            const tailCells = [];
            for (const [y, x1, x2] of tailRows) {
                for (let x = x1; x <= x2; x++) {
                    markSolid(x, y);
                    tailCells.push([x, y]);
                }
            }
            for (const [y, x1, x2] of bodyRows) {
                for (let x = x1; x <= x2; x++) markSolid(x, y);
            }

            // Contorno automático de 1px alrededor de toda la silueta
            for (let y = 0; y < 24; y++) {
                for (let x = 0; x < 24; x++) {
                    if (solid[y][x]) continue;
                    const near = (x > 0 && solid[y][x - 1]) || (x < 23 && solid[y][x + 1]) ||
                        (y > 0 && solid[y - 1][x]) || (y < 23 && solid[y + 1][x]);
                    if (near) logo[y][x] = 'k';
                }
            }

            // Cola de dos tonos (terracota y terracota clara en la punta)
            for (const [x, y] of tailCells) {
                logo[y][x] = y <= 10 ? 'T' : 't';
            }

            // Bandas del símbolo de base de datos
            for (const [y, x1, x2] of bodyRows) {
                for (let x = x1; x <= x2; x++) {
                    if (y <= 7) logo[y][x] = 'c';
                    else if (y === 8 || y === 14) logo[y][x] = 'k';
                    else if (y <= 13) logo[y][x] = 'd';
                    else logo[y][x] = 't';
                }
            }

            // Ojos grandes y lindos con brillo, mejillas, nariz y sonrisa
            const fillRect = (x1, y1, w, h, ch) => {
                for (let y = y1; y < y1 + h; y++) {
                    for (let x = x1; x < x1 + w; x++) {
                        if (x >= 0 && x < 24 && y >= 0 && y < 24) logo[y][x] = ch;
                    }
                }
            };
            fillRect(5, 9, 4, 4, 'w');   // ojo izquierdo
            fillRect(11, 9, 4, 4, 'w');  // ojo derecho
            fillRect(6, 10, 2, 2, 'i');  // iris izquierdo
            fillRect(12, 10, 2, 2, 'i'); // iris derecho
            logo[10][6] = 'w';           // brillo del ojo izquierdo
            logo[10][12] = 'w';          // brillo del ojo derecho
            fillRect(4, 13, 2, 1, 'p');  // mejilla izquierda
            fillRect(14, 13, 2, 1, 'p'); // mejilla derecha
            fillRect(9, 12, 2, 1, 'k');  // naricita
            logo[16][9] = 'k';           // sonrisa
            logo[16][12] = 'k';
            logo[17][10] = 'k';
            logo[17][11] = 'k';

            for (let y = 0; y < 24; y++) {
                for (let x = 0; x < 24; x++) {
                    const col = lc[logo[y][x]];
                    if (col) px(ctx, x, y, 1, 1, col, scale);
                }
            }
            break;
        }
        case 'settings': {
            // Controles deslizantes (opciones)
            for (const y of [5, 12, 19]) {
                px(ctx, 3, y, 18, 2, mid, scale);
            }
            const knobs = [[6, 4], [13, 11], [4, 18]];
            for (const [kx, ky] of knobs) {
                px(ctx, kx, ky, 4, 4, dark, scale);
                px(ctx, kx + 1, ky + 1, 2, 2, highlight, scale);
            }
            break;
        }
        case 'speaker-on': {
            // Bocina encendida (altavoz con ondas de sonido)
            const cream = '#F4EBD9';
            const amber = '#E3A84B';
            // Cuerpo de la bocina
            px(ctx, 3, 9, 4, 6, cream, scale);
            px(ctx, 7, 8, 1, 8, cream, scale);
            px(ctx, 8, 7, 1, 10, cream, scale);
            px(ctx, 9, 6, 1, 12, cream, scale);
            px(ctx, 10, 5, 1, 14, cream, scale);
            px(ctx, 11, 4, 2, 16, amber, scale);
            // Ondas de sonido
            px(ctx, 14, 10, 1, 5, amber, scale);
            px(ctx, 15, 9, 1, 1, amber, scale);
            px(ctx, 15, 15, 1, 1, amber, scale);
            px(ctx, 17, 8, 1, 9, amber, scale);
            px(ctx, 18, 7, 1, 1, amber, scale);
            px(ctx, 18, 17, 1, 1, amber, scale);
            break;
        }
        case 'speaker-off': {
            // Bocina apagada (altavoz con una X)
            const cream = '#F4EBD9';
            const amber = '#E3A84B';
            const off = '#D96B43';
            px(ctx, 3, 9, 4, 6, cream, scale);
            px(ctx, 7, 8, 1, 8, cream, scale);
            px(ctx, 8, 7, 1, 10, cream, scale);
            px(ctx, 9, 6, 1, 12, cream, scale);
            px(ctx, 10, 5, 1, 14, cream, scale);
            px(ctx, 11, 4, 2, 16, amber, scale);
            // X de apagado
            for (let i = 0; i < 6; i++) {
                px(ctx, 15 + i, 9 + i, 1, 1, off, scale);
                px(ctx, 20 - i, 9 + i, 1, 1, off, scale);
            }
            break;
        }
        case 'note': {
            // Nota musical (corchea)
            const cream = '#F4EBD9';
            const amber = '#E3A84B';
            // Asta vertical
            px(ctx, 13, 4, 2, 11, cream, scale);
            // Bandera curvada arriba a la derecha
            px(ctx, 15, 4, 4, 2, amber, scale);
            px(ctx, 18, 6, 2, 2, amber, scale);
            px(ctx, 17, 8, 2, 2, amber, scale);
            // Cabeza de la nota (óvalo abajo a la izquierda)
            px(ctx, 9, 13, 4, 1, cream, scale);
            px(ctx, 7, 14, 7, 4, cream, scale);
            px(ctx, 8, 18, 5, 1, cream, scale);
            // Brillo en la cabeza
            px(ctx, 9, 14, 2, 1, amber, scale);
            break;
        }
        case 'play': {
            // Triángulo play
            for (let y = 5; y <= 19; y++) {
                const h = y < 12 ? y - 4 : 20 - y;
                const w = Math.ceil(h / 2);
                const sx = 9;
                for (let x = 0; x < w; x++) px(ctx, sx + x, y, 1, 1, dark, scale);
            }
            break;
        }
        case 'trash': {
            // Papelera
            px(ctx, 6, 3, 12, 2, dark, scale);
            px(ctx, 7, 5, 10, 1, mid, scale);
            for (let y = 6; y <= 18; y++) {
                for (let x = 6; x <= 17; x++) {
                    const col = (x === 6 || x === 17 || y === 18) ? dark : mid;
                    px(ctx, x, y, 1, 1, col, scale);
                }
            }
            // tapa
            px(ctx, 8, 3, 8, 1, highlight, scale);
            break;
        }
        case 'home': {
            // Casa (adoptado)
            // techo
            for (let y = 2; y <= 8; y++) {
                const w = 16 - (y - 2) * 2;
                const sx = 4 + (y - 2);
                for (let x = 0; x < w; x++) px(ctx, sx + x, y, 1, 1, dark, scale);
            }
            // paredes
            for (let y = 9; y <= 18; y++) {
                for (let x = 4; x <= 19; x++) {
                    const col = (x === 4 || x === 19 || y === 18) ? dark : mid;
                    px(ctx, x, y, 1, 1, col, scale);
                }
            }
            // puerta
            px(ctx, 10, 13, 4, 6, '#8b4513', scale);
            // ventana
            for (let y = 10; y <= 12; y++) px(ctx, 6, y, 2, 1, '#87ceeb', scale);
            break;
        }
        case 'trophy': {
            // Trofeo (experto)
            // copa
            for (let y = 3; y <= 10; y++) {
                const w = 12 + (y - 3);
                const sx = 12 - w / 2;
                for (let x = 0; x < w; x++) {
                    const col = (x === 0 || x === w - 1) ? dark : mid;
                    px(ctx, sx + x, y, 1, 1, col, scale);
                }
            }
            // asa
            px(ctx, 3, 4, 1, 3, dark, scale);
            px(ctx, 20, 4, 1, 3, dark, scale);
            // base
            for (let y = 11; y <= 14; y++) {
                const w = y === 11 ? 10 : (y === 12 ? 14 : 18);
                const sx = 12 - w / 2;
                for (let x = 0; x < w; x++) {
                    const col = (x === 0 || x === w - 1 || y === 14) ? dark : mid;
                    px(ctx, sx + x, y, 1, 1, col, scale);
                }
            }
            break;
        }
        case 'close': {
            // Cerrar modal (X)
            for (let i = 0; i < 4; i++) {
                px(ctx, 6 + i * 3, 6 + i * 3, 3, 3, dark, scale);
                px(ctx, 18 - i * 3, 6 + i * 3, 3, 3, dark, scale);
            }
            break;
        }
        case 'arrow-right': {
            // Flecha derecha (siguiente caso)
            for (let y = 7; y <= 17; y++) {
                px(ctx, 8, y, 8, 1, dark, scale);
            }
            // punta
            px(ctx, 14, 5, 2, 1, dark, scale);
            px(ctx, 14, 19, 2, 1, dark, scale);
            px(ctx, 15, 6, 1, 1, dark, scale);
            px(ctx, 15, 18, 1, 1, dark, scale);
            break;
        }
        case 'database': {
            // Cilindro BD (esquema)
            // elipses
            for (let r = 0; r < 3; r++) {
                const y = 3 + r * 7;
                for (let x = 4; x <= 19; x++) {
                    const dx = x - 11.5;
                    if (dx * dx <= 50) px(ctx, x, y, 1, 1, dark, scale);
                }
            }
            // lados
            for (let y = 3; y <= 17; y++) {
                px(ctx, 4, y, 1, 1, dark, scale);
                px(ctx, 19, y, 1, 1, dark, scale);
            }
            // base
            for (let x = 4; x <= 19; x++) px(ctx, x, 20, 1, 1, dark, scale);
            break;
        }
        case 'paw': {
            // Huella de pata (gatos)
            px(ctx, 10, 8, 4, 4, mid, scale); // almohadilla central
            px(ctx, 6, 4, 3, 3, mid, scale);   // dedo 1
            px(ctx, 15, 4, 3, 3, mid, scale);  // dedo 2
            px(ctx, 4, 10, 3, 3, mid, scale);  // dedo 3
            px(ctx, 17, 10, 3, 3, mid, scale); // dedo 4
            break;
        }
        case 'folder': {
            // Carpeta de tarjetas
            px(ctx, 3, 7, 8, 3, dark, scale);
            px(ctx, 5, 5, 6, 2, mid, scale);
            for (let y = 8; y <= 19; y++) {
                for (let x = 3; x <= 20; x++) {
                    const col = (x === 3 || x === 20 || y === 19) ? dark : (y < 11 ? light : mid);
                    px(ctx, x, y, 1, 1, col, scale);
                }
            }
            px(ctx, 6, 12, 12, 1, highlight, scale);
            px(ctx, 6, 15, 9, 1, highlight, scale);
            break;
        }
        case 'card': {
            // Tarjeta de ayuda con renglones
            for (let y = 4; y <= 19; y++) {
                for (let x = 5; x <= 18; x++) {
                    const col = (x === 5 || x === 18 || y === 4 || y === 19) ? dark : light;
                    px(ctx, x, y, 1, 1, col, scale);
                }
            }
            px(ctx, 8, 8, 7, 2, mid, scale);
            px(ctx, 8, 12, 9, 1, dark, scale);
            px(ctx, 8, 15, 6, 1, dark, scale);
            break;
        }
        case 'save': {
            // Disquete pixelado
            px(ctx, 4, 4, 16, 16, dark, scale);
            px(ctx, 6, 6, 12, 5, light, scale);
            px(ctx, 7, 7, 10, 3, mid, scale);
            px(ctx, 8, 13, 8, 5, mid, scale);
            px(ctx, 10, 14, 4, 2, highlight, scale);
            px(ctx, 14, 14, 1, 3, dark, scale);
            break;
        }
        case 'sparkle': {
            // Destello de tarjeta guardada
            px(ctx, 11, 3, 2, 18, mid, scale);
            px(ctx, 3, 11, 18, 2, mid, scale);
            px(ctx, 8, 8, 8, 8, highlight, scale);
            px(ctx, 10, 6, 4, 12, light, scale);
            px(ctx, 6, 10, 12, 4, light, scale);
            break;
        }
        default: {
            // Fallback: cuadro con interrogante
            for (let x = 2; x <= 21; x++) px(ctx, x, 2, 1, 1, dark, scale);
            for (let x = 2; x <= 21; x++) px(ctx, x, 21, 1, 1, dark, scale);
            for (let y = 2; y <= 21; y++) px(ctx, 2, y, 1, 1, dark, scale);
            for (let y = 2; y <= 21; y++) px(ctx, 21, y, 1, 1, dark, scale);
            px(ctx, 11, 8, 2, 1, dark, scale);
            px(ctx, 11, 11, 2, 1, dark, scale);
            px(ctx, 11, 13, 2, 1, dark, scale);
        }
    }

    iconCache.set(cacheKey, canvas);
    return canvas;
}

/**
 * Devuelve el icono como data URL para usar en <img>.
 * @param {string} name
 * @param {number} [size=24]
 * @returns {string}
 */
export function getIconDataURL(name, size = 24) {
    const canvas = generateIcon(name, size);
    return canvas.toDataURL('image/png');
}

/**
 * Inyecta todos los iconos necesarios en el DOM como <img data-icon="...">.
 * Llama a esto al arrancar la app.
 */
export function injectIcons() {
    const iconNames = [
        'cat', 'cat-filled', 'shelter-logo', 'book', 'lock', 'bulb', 'eye',
        'check', 'cross', 'speaker-on', 'speaker-off', 'note',
        'play', 'trash', 'home', 'trophy', 'close', 'arrow-right',
        'database', 'paw', 'folder', 'card', 'save', 'sparkle', 'settings'
    ];
    for (const name of iconNames) {
        // Pre-generar a 24px para cache
        generateIcon(name, 24);
    }
}