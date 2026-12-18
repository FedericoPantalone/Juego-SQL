/**
 * Tests de sprites: verifica que generateCatSprite produce canvas válidos
 * con dimensiones correctas y colores coherentes con el pelaje.
 * Usa @napi-rs/canvas directamente para tests sin navegador.
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';

// Configurar globals para que sprites.js funcione
global.HTMLCanvasElement = class HTMLCanvasElement {
    constructor() {
        this.width = 0;
        this.height = 0;
    }
    getContext(type) {
        if (type === '2d') return createCanvas(1, 1).getContext('2d');
        return null;
    }
    toDataURL() { return ''; }
};

global.CanvasRenderingContext2D = createCanvas(1, 1).getContext('2d').constructor;
global.document = {
    createElement: (tag) => {
        if (tag === 'canvas') return createCanvas(64, 64);
        return {};
    }
};

// Sobrescribir createCanvas en el módulo sprites para usar nuestra implementación
import { generateCatSprite, CAT_TRAITS, PALETTES } from '../src/sprites.js';

// Monkey-patch del canvas en sprites.js
import * as spritesModule from '../src/sprites.js';
// El módulo usa document.createElement('canvas') y getContext('2d')
// Nuestra configuración global debería funcionar

describe('Sprites - Generación básica', () => {
    it('Genera canvas 64x64 por defecto', () => {
        const cat = { id: 1, color: 'negro', adoptado: 0 };
        const canvas = generateCatSprite(cat);
        assert.ok(canvas);
        assert.equal(canvas.width, 64);
        assert.equal(canvas.height, 64);
    });

    it('Genera canvas del tamaño solicitado', () => {
        const cat = { id: 1, color: 'negro', adoptado: 0 };
        const canvas = generateCatSprite(cat, 128);
        assert.equal(canvas.width, 128);
        assert.equal(canvas.height, 128);
    });

    it('Caché funciona: misma llamada devuelve misma instancia', () => {
        const cat = { id: 1, color: 'negro', adoptado: 0 };
        const c1 = generateCatSprite(cat);
        const c2 = generateCatSprite(cat);
        assert.strictEqual(c1, c2);
    });

    it('Caché distingue por id, color, adoptado y size', () => {
        const base = { id: 1, color: 'negro', adoptado: 0 };
        const c1 = generateCatSprite(base, 64);
        const c2 = generateCatSprite({ ...base, color: 'blanco' }, 64);
        const c3 = generateCatSprite({ ...base, adoptado: 1 }, 64);
        const c4 = generateCatSprite(base, 128);
        assert.notStrictEqual(c1, c2);
        assert.notStrictEqual(c1, c3);
        assert.notStrictEqual(c1, c4);
    });
});

describe('Sprites - Coherencia con datos del gato', () => {
    const testCats = [
        { id: 1, color: 'negro', adoptado: 1 },
        { id: 2, color: 'naranja', adoptado: 1 },
        { id: 3, color: 'blanco', adoptado: 0 },
        { id: 4, color: 'negro', adoptado: 0 },
        { id: 5, color: 'gris', adoptado: 1 },
        { id: 6, color: 'atigrado', adoptado: 1 },
        { id: 7, color: 'negro', adoptado: 0 },
        { id: 8, color: 'atigrado', adoptado: 0 },
        { id: 9, color: 'blanco', adoptado: 1 },
        { id: 10, color: 'naranja', adoptado: 0 }
    ];

    for (const cat of testCats) {
        it(`Gato ${cat.id} (${cat.color}) genera sprite sin error`, () => {
            const canvas = generateCatSprite(cat);
            assert.ok(canvas);
            const ctx = canvas.getContext('2d');
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            // Verificar que no está vacío (algun píxel no transparente)
            let hasContent = false;
            for (let i = 3; i < data.length; i += 4) {
                if (data[i] > 0) { hasContent = true; break; }
            }
            assert.ok(hasContent, 'Sprite debería tener píxeles visibles');
        });
    }

    it('Gatos adoptados tienen collar (píxeles dorados)', () => {
        const catAdopted = { id: 1, color: 'negro', adoptado: 1 };
        const catNot = { id: 1, color: 'negro', adoptado: 0 };
        const c1 = generateCatSprite(catAdopted);
        const c2 = generateCatSprite(catNot);
        const ctx1 = c1.getContext('2d');
        const ctx2 = c2.getContext('2d');
        const d1 = ctx1.getImageData(0, 0, 64, 64).data;
        const d2 = ctx2.getImageData(0, 0, 64, 64).data;

        // Buscar píxeles dorados (#ffd900 approx) en zona del collar (y ~31-33)
        function hasGold(data) {
            for (let y = 31; y <= 33; y++) {
                for (let x = 26; x <= 38; x++) {
                    const i = (y * 64 + x) * 4;
                    const r = data[i], g = data[i+1], b = data[i+2];
                    if (r > 200 && g > 180 && b < 50) return true;
                }
            }
            return false;
        }
        assert.ok(hasGold(d1), 'Gato adoptado debería tener collar dorado');
        // El no adoptado puede no tenerlo (pero no fallamos si por casualidad hay color similar)
    });
});

describe('Sprites - Rasgos únicos por gato', () => {
    it('Los 10 gatos tienen rasgos definidos', () => {
        for (let id = 1; id <= 10; id++) {
            assert.ok(CAT_TRAITS[id], `Faltan rasgos para gato ${id}`);
            const t = CAT_TRAITS[id];
            assert.ok(t.eyeColor);
            assert.ok(t.pattern);
            assert.ok(typeof t.earNotch === 'boolean');
            assert.ok(['solid', 'tabby', 'spots', 'tuxedo'].includes(t.pattern));
            assert.ok(['up', 'down', 'straight'].includes(t.tailCurve));
        }
    });

    it('Al menos 3 gatos tienen patrones distintos', () => {
        const patterns = new Set();
        for (let id = 1; id <= 10; id++) patterns.add(CAT_TRAITS[id].pattern);
        assert.ok(patterns.size >= 3, `Debería haber al menos 3 patrones, hay ${patterns.size}`);
    });
});

describe('Sprites - Orejas y cola', () => {
    const alphaAt = (canvas, x, y) => canvas.getContext('2d').getImageData(x, y, 1, 1).data[3];

    it('las orejas apuntan hacia arriba y están pegadas a la cabeza', () => {
        const canvas = generateCatSprite({ id: 1, color: 'negro', adoptado: 0 });
        // Punta arriba, con la base apoyada en la cabeza (y=13 toca y=14)
        assert.ok(alphaAt(canvas, 26, 4) > 0, 'Falta la punta de la oreja izquierda');
        assert.ok(alphaAt(canvas, 38, 4) > 0, 'Falta la punta de la oreja derecha');
        assert.equal(alphaAt(canvas, 26, 1), 0, 'La oreja izquierda no debe sobresalir por arriba');
        assert.ok(alphaAt(canvas, 25, 13) > 0, 'La oreja izquierda debe tocar la cabeza');
        assert.ok(alphaAt(canvas, 39, 13) > 0, 'La oreja derecha debe tocar la cabeza');
        // El ancho crece de la punta a la base (triángulo hacia arriba)
        const rowWidth = (y) => {
            let count = 0;
            for (let x = 16; x <= 48; x++) {
                if (alphaAt(canvas, x, y) > 0) count++;
            }
            return count;
        };
        assert.ok(rowWidth(4) < rowWidth(12), 'Las orejas deben ser más anchas en la base');
    });

    it('los bigotes son 3 líneas horizontales separadas a cada lado', () => {
        const canvas = generateCatSprite({ id: 1, color: 'negro', adoptado: 0 });
        for (const y of [23, 26, 29]) {
            for (const x of [18, 19, 20, 43, 44, 45]) {
                assert.ok(alphaAt(canvas, x, y) > 0, `Falta bigote en (${x}, ${y})`);
            }
        }
        // Entre línea y línea debe haber aire (no un rectángulo lleno)
        for (const y of [24, 25, 27, 28]) {
            for (const x of [18, 19, 20, 43, 44, 45]) {
                assert.equal(alphaAt(canvas, x, y), 0, `Los bigotes no deben rellenar (${x}, ${y})`);
            }
        }
    });

    it('la cola sale pegada del cuerpo, se curva y tiene grosor visible', () => {
        const tips = {
            1: [45, 36], // up
            2: [47, 44], // straight
            3: [43, 50]  // down
        };
        for (const [id, [tx, ty]] of Object.entries(tips)) {
            const canvas = generateCatSprite({ id: Number(id), color: 'negro', adoptado: 0 });
            assert.ok(alphaAt(canvas, 37, 46) > 0, `Gato ${id}: la cola debe nacer pegada al cuerpo`);
            assert.ok(alphaAt(canvas, tx, ty) > 0, `Gato ${id}: falta la curva de la cola`);
            assert.ok(alphaAt(canvas, tx + 1, ty) > 0, `Gato ${id}: la cola debe tener al menos 2px de grosor`);
        }
    });
});

describe('Sprites - Paletas de color', () => {
    it('Cada color de pelaje tiene 4 tonos', () => {
        for (const [color, tones] of Object.entries(PALETTES)) {
            assert.equal(tones.length, 4, `Paleta ${color} debe tener 4 tonos`);
            for (const tone of tones) {
                assert.ok(/^#[0-9a-fA-F]{6}$/.test(tone), `Tono inválido: ${tone}`);
            }
        }
    });

    it('Colores esperados están definidos', () => {
        const expected = ['negro', 'naranja', 'blanco', 'gris', 'atigrado'];
        for (const c of expected) assert.ok(PALETTES[c], `Falta paleta ${c}`);
    });
});