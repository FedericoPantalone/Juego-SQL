/**
 * Pantalla de inicio de CODE SHELTER.
 * Dibuja en canvas una fachada pixel art del refugio de mascotas visto desde fuera,
 * con animaciones sutiles (nubes, parpadeos, humo, luces y flores).
 * Sin imágenes externas: todo se dibuja con rectángulos de píxeles.
 * @module start-screen
 */

const W = 320;
const H = 180;
const SCALE = 4;

const P = {
    skyTop: '#8FCBE0',
    skyMid: '#B4DFEA',
    skyLow: '#F2E4BF',
    cloud: '#FBF4E4',
    cloudShade: '#DFD0B8',
    sun: '#F4C95D',
    sunLight: '#F9DC7A',
    sunRay: '#F7E3A1',
    hill: '#A6C99F',
    hillDark: '#86B187',
    grass: '#84B47E',
    grassLight: '#9FCB8B',
    grassDark: '#5F8D68',
    path: '#E4D3B2',
    pathDark: '#C9B896',
    wall: '#F1D9B5',
    wallShade: '#DFC39A',
    wallLight: '#FBEBD0',
    beam: '#8A6A58',
    wood: '#B08D78',
    woodDark: '#6B5346',
    woodLight: '#C9A88F',
    roof: '#D96B43',
    roofDark: '#B85436',
    roofLight: '#EE9A6C',
    ink: '#231F20',
    panel: '#3A2E2B',
    glass: '#F8E6BE',
    glassWarm: '#FCEBC0',
    cream: '#F4EBD9',
    creamDark: '#DFD0B8',
    terracotta: '#D96B43',
    terracottaDark: '#B85436',
    amber: '#E3A84B',
    amberDark: '#C48D3A',
    sage: '#5F8D68',
    sageLight: '#8FBF96',
    lilac: '#C9B6E4',
    lilacDark: '#9B83C4',
    pink: '#E8A08A',
    sky: '#A8D8EA',
    cat: '#E8A45C',
    catDark: '#C97F3A',
    dog: '#B08D78',
    dogDark: '#8A6A58',
    rabbit: '#FFF6E6',
    rabbitShade: '#E7D8C2',
    bird: '#C9B6E4',
    birdDark: '#9B83C4'
};

/** @type {HTMLCanvasElement|null} */
let startCanvas = null;
/** @type {CanvasRenderingContext2D|null} */
let startCtx = null;
let frameId = 0;
let running = false;
let startTime = 0;

function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
}

/** Dibuja un círculo pixelado relleno por filas. */
function pixelCircle(ctx, cx, cy, r, color) {
    for (let dy = -r; dy <= r; dy++) {
        const half = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
        rect(ctx, cx - half, cy + dy, half * 2 + 1, 1, color);
    }
}

function drawSky(ctx, t) {
    rect(ctx, 0, 0, W, 42, P.skyTop);
    rect(ctx, 0, 42, W, 34, P.skyMid);
    rect(ctx, 0, 76, W, 62, P.skyLow);

    // Sol con rayos que parpadean suavemente
    const rayPhase = Math.floor(t * 1.5) % 2;
    for (let i = 0; i < 8; i++) {
        const angle = (Math.PI / 4) * i;
        const len = 16 + ((i + rayPhase) % 2) * 3;
        const x = Math.round(52 + Math.cos(angle) * len);
        const y = Math.round(32 + Math.sin(angle) * len);
        rect(ctx, x - 1, y - 1, 3, 3, P.sunRay);
    }
    pixelCircle(ctx, 52, 32, 12, P.sunRay);
    pixelCircle(ctx, 52, 32, 10, P.sun);
    pixelCircle(ctx, 49, 29, 5, P.sunLight);

    // Nubes que se desplazan despacio
    const clouds = [
        { x: 30, y: 18, speed: 3 },
        { x: 190, y: 26, speed: 2 },
        { x: 268, y: 12, speed: 4 }
    ];
    for (const cloud of clouds) {
        const cx = ((cloud.x + t * cloud.speed) % (W + 70)) - 35;
        drawCloud(ctx, Math.round(cx), cloud.y);
    }
}

function drawCloud(ctx, x, y) {
    rect(ctx, x, y + 4, 30, 6, P.cloud);
    rect(ctx, x + 6, y, 16, 5, P.cloud);
    rect(ctx, x + 14, y - 3, 12, 5, P.cloud);
    rect(ctx, x + 24, y + 2, 10, 5, P.cloud);
    rect(ctx, x + 3, y + 9, 24, 2, P.cloudShade);
}

function drawHills(ctx) {
    // Colinas lejanas
    rect(ctx, 0, 116, W, 26, P.hill);
    for (let x = 0; x < 86; x += 4) {
        const h = Math.round(10 * Math.sin((x / 86) * Math.PI));
        rect(ctx, x, 116 - h, 4, h, P.hill);
    }
    for (let x = 234; x < 320; x += 4) {
        const h = Math.round(12 * Math.sin(((x - 234) / 86) * Math.PI));
        rect(ctx, x, 116 - h, 4, h, P.hill);
    }
    rect(ctx, 0, 124, W, 18, P.hillDark);

    // Arbolitos de fondo a los lados
    drawTree(ctx, 24, 100);
    drawTree(ctx, 296, 96);
}

function drawTree(ctx, x, y) {
    rect(ctx, x - 3, y + 22, 6, 18, P.woodDark);
    rect(ctx, x - 3, y + 22, 2, 18, P.wood);
    pixelCircle(ctx, x, y + 10, 15, P.sage);
    pixelCircle(ctx, x - 6, y + 6, 9, P.sageLight);
    pixelCircle(ctx, x + 8, y + 12, 8, P.sage);
    rect(ctx, x - 10, y + 16, 20, 3, P.grassDark);
}

function drawGround(ctx) {
    rect(ctx, 0, 138, W, 42, P.grass);
    rect(ctx, 0, 138, W, 4, P.grassLight);
    rect(ctx, 0, 170, W, 10, P.grassDark);

    // Textura de césped
    const tufts = [
        [12, 150], [28, 160], [44, 146], [58, 168], [86, 156],
        [98, 172], [214, 150], [228, 162], [246, 146], [262, 168],
        [280, 154], [298, 164], [36, 172], [274, 174]
    ];
    for (const [x, y] of tufts) {
        rect(ctx, x, y, 2, 3, P.grassDark);
        rect(ctx, x + 2, y + 1, 2, 2, P.grassLight);
    }

    // Camino de piedra hasta la puerta
    const pathRows = [
        [148, 144, 176],
        [152, 140, 180],
        [158, 134, 186],
        [166, 128, 192],
        [176, 122, 198]
    ];
    for (const [y, x1, x2] of pathRows) {
        rect(ctx, x1, y, x2 - x1, 6, P.path);
        rect(ctx, x1, y + 5, x2 - x1, 1, P.pathDark);
    }
    for (let i = 0; i < 5; i++) {
        const y = 153 + i * 6;
        rect(ctx, 152 - i * 5, y, 1, 4, P.pathDark);
        rect(ctx, 168 + i * 5, y, 1, 4, P.pathDark);
    }
    // Felpudo de bienvenida
    rect(ctx, 146, 147, 28, 4, P.cream);
    rect(ctx, 146, 149, 28, 1, P.terracotta);
    rect(ctx, 146, 147, 3, 4, P.terracotta);
    rect(ctx, 171, 147, 3, 4, P.terracotta);
}

function drawFence(ctx, x1, x2) {
    rect(ctx, x1, 140, x2 - x1, 2, P.woodDark);
    rect(ctx, x1, 148, x2 - x1, 2, P.woodDark);
    for (let x = x1 + 2; x <= x2 - 6; x += 9) {
        rect(ctx, x, 136, 6, 15, P.cream);
        rect(ctx, x, 136, 2, 15, P.creamDark);
        rect(ctx, x + 1, 133, 4, 3, P.cream);
        rect(ctx, x + 2, 132, 2, 1, P.cream);
    }
}

function drawBuilding(ctx, t) {
    const bx = 62;
    const bw = 196;
    const by = 66;
    const bh = 82;

    // Fachada
    rect(ctx, bx, by, bw, bh, P.wall);
    rect(ctx, bx, by, 4, bh, P.wallLight);
    rect(ctx, bx + bw - 5, by, 5, bh, P.wallShade);
    rect(ctx, bx, by + bh - 6, bw, 6, P.beam);
    rect(ctx, bx, by, bw, 3, P.beam);
    for (let x = bx + 16; x < bx + bw - 8; x += 16) {
        rect(ctx, x, by + 3, 1, bh - 9, P.wallShade);
    }

    // Tejado de tejas
    for (let y = 36; y <= 66; y++) {
        const p = (y - 36) / 30;
        const x1 = Math.round(88 - p * 34);
        const x2 = Math.round(232 + p * 34);
        rect(ctx, x1, y, x2 - x1, 1, y % 4 === 0 ? P.roofDark : P.roof);
    }
    // Brillo del tejado
    for (let y = 38; y <= 62; y += 4) {
        const p = (y - 36) / 30;
        const x1 = Math.round(88 - p * 34) + 6;
        rect(ctx, x1, y, 22, 2, P.roofLight);
    }
    // Tejas escalonadas
    for (let y = 42; y <= 62; y += 5) {
        const p = (y - 36) / 30;
        const x1 = Math.round(88 - p * 34);
        const x2 = Math.round(232 + p * 34);
        for (let x = x1 + 4; x < x2 - 4; x += 12) {
            rect(ctx, x, y, 6, 2, P.roofDark);
            rect(ctx, x, y, 4, 1, P.roofLight);
        }
    }
    // Alero de madera
    rect(ctx, 52, 64, 216, 4, P.woodDark);
    rect(ctx, 54, 64, 212, 1, P.woodLight);

    // Chimenea con humo
    rect(ctx, 218, 22, 16, 22, P.terracottaDark);
    rect(ctx, 218, 22, 5, 22, P.terracotta);
    rect(ctx, 215, 20, 22, 4, P.woodDark);
    for (let i = 0; i < 3; i++) {
        const phase = ((t * 0.14 + i / 3) % 1);
        const sy = Math.round(18 - phase * 20);
        const sx = Math.round(226 + Math.sin(phase * 5 + i) * 5);
        const size = 4 + Math.round(phase * 3);
        rect(ctx, sx, sy, size, size, P.creamDark);
        rect(ctx, sx + 1, sy, Math.max(1, size - 2), 1, P.cloud);
    }

    // Bombillas bajo el alero (parpadeo sutil)
    for (let i = 0; i < 9; i++) {
        const lx = 70 + i * 22;
        const on = (Math.floor(t * 1.5) + i) % 3 !== 0;
        rect(ctx, lx, 69, 3, 3, on ? P.amber : P.amberDark);
        rect(ctx, lx, 68, 1, 1, P.woodDark);
    }

    drawWindow(ctx, 72, 93, 28, 26, 'cat', t, 0);
    drawWindow(ctx, 106, 93, 28, 26, 'dog', t, 0.8);
    drawWindow(ctx, 186, 93, 28, 26, 'rabbit', t, 1.7);
    drawWindow(ctx, 220, 93, 28, 26, 'bird', t, 2.4);

    drawDoor(ctx, t);
    drawSign(ctx);
    drawLantern(ctx, 133, 104, t, 0);
    drawLantern(ctx, 183, 104, t, 0.6);
}

function drawWindow(ctx, x, y, w, h, pet, t, blinkOffset) {
    // Marco
    rect(ctx, x - 3, y - 3, w + 6, h + 6, P.woodDark);
    rect(ctx, x - 1, y - 1, w + 2, h + 2, P.wood);
    // Cristal cálido
    rect(ctx, x, y, w, h, P.glass);
    rect(ctx, x, y, w, 5, P.glassWarm);
    rect(ctx, x + w - 6, y + 5, 6, h - 5, P.creamDark);
    // Reflejo
    rect(ctx, x + 3, y + 4, 2, 9, P.cream);
    rect(ctx, x + 6, y + 6, 2, 5, P.cream);

    const blink = ((t + blinkOffset) % 3.4) < 0.15;
    if (pet === 'cat') drawCatInWindow(ctx, x, y, w, h, blink, t);
    else if (pet === 'dog') drawDogInWindow(ctx, x, y, w, h, blink, t);
    else if (pet === 'rabbit') drawRabbitInWindow(ctx, x, y, w, h, blink);
    else drawBirdInWindow(ctx, x, y, w, h, blink, t);

    // Alféizar y jardinera con flores
    rect(ctx, x - 5, y + h + 2, w + 10, 4, P.woodDark);
    rect(ctx, x - 3, y + h + 3, w + 6, 1, P.woodLight);
    rect(ctx, x, y + h + 7, w, 8, P.terracottaDark);
    rect(ctx, x, y + h + 7, w, 2, P.terracotta);
    const petals = [P.amber, P.terracotta, P.lilac, P.cream];
    for (let i = 0; i < 5; i++) {
        const fx = x + 4 + i * 5;
        const fy = y + h + 5 + (i % 2);
        rect(ctx, fx + 1, fy + 2, 1, 3, P.sage);
        rect(ctx, fx, fy, 3, 2, petals[i % petals.length]);
        rect(ctx, fx + 1, fy + 1, 1, 1, P.amberDark);
    }
}

function drawCatInWindow(ctx, x, y, w, h, blink, t) {
    const cx = x + Math.floor(w / 2);
    const top = y + 8;
    // Cuerpo y cabeza
    rect(ctx, cx - 7, top + 2, 14, 14, P.cat);
    rect(ctx, cx - 7, top + 2, 2, 14, P.catDark);
    // Orejas
    rect(ctx, cx - 8, top - 3, 4, 5, P.cat);
    rect(ctx, cx + 4, top - 3, 4, 5, P.cat);
    rect(ctx, cx - 7, top - 2, 2, 2, P.pink);
    rect(ctx, cx + 5, top - 2, 2, 2, P.pink);
    // Hocico crema
    rect(ctx, cx - 4, top + 8, 8, 5, P.cream);
    rect(ctx, cx - 5, top + 9, 10, 3, P.cream);
    // Ojos grandes
    if (blink) {
        rect(ctx, cx - 6, top + 5, 4, 2, P.ink);
        rect(ctx, cx + 2, top + 5, 4, 2, P.ink);
    } else {
        rect(ctx, cx - 6, top + 3, 4, 4, P.cream);
        rect(ctx, cx + 2, top + 3, 4, 4, P.cream);
        rect(ctx, cx - 5, top + 4, 2, 3, P.ink);
        rect(ctx, cx + 3, top + 4, 2, 3, P.ink);
        rect(ctx, cx - 5, top + 4, 1, 1, P.cream);
        rect(ctx, cx + 3, top + 4, 1, 1, P.cream);
    }
    // Nariz y boca
    rect(ctx, cx - 1, top + 9, 2, 1, P.pink);
    rect(ctx, cx - 2, top + 11, 1, 1, P.ink);
    rect(ctx, cx + 1, top + 11, 1, 1, P.ink);
    // Bigotes
    rect(ctx, cx - 10, top + 9, 4, 1, P.cream);
    rect(ctx, cx + 6, top + 9, 4, 1, P.cream);
    // Cola moviéndose despacio
    const tailUp = Math.floor(t * 1.2) % 2;
    rect(ctx, cx + 7, top + 11 + tailUp, 5, 2, P.catDark);
    rect(ctx, cx + 11, top + 9 + tailUp, 2, 3, P.catDark);
    // Patitas en el alféizar
    rect(ctx, cx - 5, y + h - 4, 4, 4, P.cat);
    rect(ctx, cx + 1, y + h - 4, 4, 4, P.cat);
    rect(ctx, cx - 5, y + h - 4, 1, 3, P.catDark);
    rect(ctx, cx + 4, y + h - 4, 1, 3, P.catDark);
}

function drawDogInWindow(ctx, x, y, w, h, blink, t) {
    const cx = x + Math.floor(w / 2);
    const top = y + 8;
    // Cuerpo
    rect(ctx, cx - 8, top + 3, 16, 13, P.dog);
    rect(ctx, cx - 8, top + 3, 2, 13, P.dogDark);
    // Orejas caídas
    rect(ctx, cx - 11, top, 4, 9, P.dogDark);
    rect(ctx, cx + 7, top, 4, 9, P.dogDark);
    // Cabeza
    rect(ctx, cx - 7, top, 14, 12, P.dog);
    rect(ctx, cx - 4, top + 6, 8, 6, P.cream);
    // Ojos
    if (blink) {
        rect(ctx, cx - 5, top + 3, 3, 2, P.ink);
        rect(ctx, cx + 2, top + 3, 3, 2, P.ink);
    } else {
        rect(ctx, cx - 5, top + 2, 3, 3, P.cream);
        rect(ctx, cx + 2, top + 2, 3, 3, P.cream);
        rect(ctx, cx - 4, top + 3, 2, 2, P.ink);
        rect(ctx, cx + 2, top + 3, 2, 2, P.ink);
    }
    // Hocico, nariz y lengua animada
    rect(ctx, cx - 2, top + 6, 4, 2, P.ink);
    rect(ctx, cx - 1, top + 6, 2, 1, P.woodLight);
    const pant = Math.floor(t * 2) % 2;
    rect(ctx, cx - 1, top + 9, 2, pant ? 3 : 2, P.pink);
    // Patas
    rect(ctx, cx - 6, y + h - 4, 4, 4, P.cream);
    rect(ctx, cx + 2, y + h - 4, 4, 4, P.cream);
}

function drawRabbitInWindow(ctx, x, y, w, h, blink) {
    const cx = x + Math.floor(w / 2);
    const top = y + 10;
    // Orejas largas
    rect(ctx, cx - 5, top - 9, 4, 11, P.rabbit);
    rect(ctx, cx + 1, top - 9, 4, 11, P.rabbit);
    rect(ctx, cx - 4, top - 7, 2, 7, P.pink);
    rect(ctx, cx + 2, top - 7, 2, 7, P.pink);
    // Cabeza y cuerpo
    rect(ctx, cx - 7, top, 14, 11, P.rabbit);
    rect(ctx, cx - 6, top + 2, 12, 2, P.rabbitShade);
    rect(ctx, cx - 6, top + 10, 12, 6, P.rabbit);
    rect(ctx, cx + 4, top + 10, 2, 6, P.rabbitShade);
    // Ojos
    if (blink) {
        rect(ctx, cx - 5, top + 4, 3, 1, P.ink);
        rect(ctx, cx + 2, top + 4, 3, 1, P.ink);
    } else {
        rect(ctx, cx - 5, top + 3, 3, 3, P.ink);
        rect(ctx, cx + 2, top + 3, 3, 3, P.ink);
        rect(ctx, cx - 5, top + 3, 1, 1, P.cream);
        rect(ctx, cx + 2, top + 3, 1, 1, P.cream);
    }
    // Nariz y dientes
    rect(ctx, cx - 1, top + 6, 2, 2, P.pink);
    rect(ctx, cx - 1, top + 8, 2, 2, P.cream);
    // Patitas
    rect(ctx, cx - 5, y + h - 4, 10, 4, P.rabbit);
    rect(ctx, cx - 5, y + h - 4, 2, 3, P.rabbitShade);
}

function drawBirdInWindow(ctx, x, y, w, h, blink, t) {
    const cx = x + Math.floor(w / 2);
    const top = y + 13;
    // Percha
    rect(ctx, x + 3, y + h - 5, w - 6, 2, P.woodDark);
    // Cuerpo
    rect(ctx, cx - 6, top, 11, 8, P.bird);
    rect(ctx, cx - 6, top, 11, 2, P.cream);
    rect(ctx, cx + 3, top + 2, 2, 6, P.birdDark);
    // Cabeza
    rect(ctx, cx - 2, top - 4, 7, 6, P.bird);
    rect(ctx, cx - 2, top - 4, 7, 2, P.cream);
    // Ala que aletea
    const flapped = Math.floor(t * 2) % 2 === 0;
    rect(ctx, cx - 4, top + (flapped ? 1 : 3), 4, flapped ? 3 : 2, P.birdDark);
    // Pico y ojo
    rect(ctx, cx + 5, top - 1, 3, 2, P.amber);
    if (blink) rect(ctx, cx + 1, top - 2, 2, 1, P.ink);
    else {
        rect(ctx, cx + 1, top - 2, 2, 2, P.ink);
        rect(ctx, cx + 1, top - 2, 1, 1, P.cream);
    }
    // Patas
    rect(ctx, cx - 1, y + h - 6, 1, 2, P.amberDark);
    rect(ctx, cx + 2, y + h - 6, 1, 2, P.amberDark);
    // Notas musicales que suben despacio
    const noteY = Math.round(top - 8 - ((t * 3) % 14));
    if (noteY > y - 6) {
        rect(ctx, cx + 10, noteY, 2, 5, P.sage);
        rect(ctx, cx + 10, noteY + 4, 3, 2, P.sage);
    }
}

function drawDoor(ctx, t) {
    // Toldo a rayas
    for (let i = 0; i < 6; i++) {
        const x = 136 + i * 8;
        const color = i % 2 === 0 ? P.terracotta : P.cream;
        rect(ctx, x, 88, 8, 9, color);
        rect(ctx, x, 95, 8, 2, i % 2 === 0 ? P.terracottaDark : P.creamDark);
        rect(ctx, x + 1, 97, 6, 2, color);
    }
    rect(ctx, 133, 86, 54, 3, P.woodDark);

    // Marco y puerta
    rect(ctx, 140, 100, 40, 48, P.woodDark);
    rect(ctx, 143, 102, 34, 46, P.terracottaDark);
    rect(ctx, 146, 105, 28, 43, P.terracotta);
    // Tablas verticales
    for (let i = 1; i < 4; i++) {
        rect(ctx, 146 + i * 7, 105, 1, 43, P.roofDark);
    }
    // Ventanita superior de la puerta
    rect(ctx, 149, 108, 22, 14, P.woodDark);
    rect(ctx, 150, 109, 20, 12, P.glass);
    rect(ctx, 152, 110, 4, 8, P.cream);
    rect(ctx, 165, 112, 3, 5, P.glassWarm);
    // Letrerito abierto
    const glow = Math.floor(t * 1.5) % 2 === 0 ? P.amber : P.amberDark;
    rect(ctx, 152, 124, 16, 7, P.woodDark);
    rect(ctx, 153, 125, 14, 5, P.cream);
    rect(ctx, 155, 127, 10, 2, glow);
    // Pomos
    rect(ctx, 170, 132, 3, 3, P.amber);
    rect(ctx, 171, 133, 1, 1, P.cream);
    // Gaterilla (cat flap)
    rect(ctx, 153, 137, 14, 10, P.woodDark);
    rect(ctx, 155, 139, 10, 8, P.ink);
    rect(ctx, 157, 141, 6, 5, P.panel);
}

function drawSign(ctx) {
    // Cartel de madera con el nombre del juego
    rect(ctx, 96, 68, 128, 20, P.woodDark);
    rect(ctx, 99, 70, 122, 16, P.cream);
    rect(ctx, 99, 70, 122, 2, P.woodLight);
    rect(ctx, 99, 84, 122, 2, P.creamDark);
    // Clavos
    rect(ctx, 102, 73, 2, 2, P.amberDark);
    rect(ctx, 216, 73, 2, 2, P.amberDark);
    // Pequeñas orejitas decorativas a los lados
    rect(ctx, 104, 76, 4, 4, P.terracotta);
    rect(ctx, 105, 75, 2, 2, P.terracotta);
    rect(ctx, 212, 76, 4, 4, P.terracotta);
    rect(ctx, 213, 75, 2, 2, P.terracotta);

    ctx.save();
    ctx.font = 'bold 12px "Courier New", "Consolas", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const code = 'CODE';
    const shelter = 'SHELTER';
    const wCode = ctx.measureText(code).width;
    const wShelter = ctx.measureText(shelter).width;
    const gap = 5;
    const startX = Math.round(160 - (wCode + gap + wShelter) / 2);
    ctx.fillStyle = P.roofLight;
    ctx.fillText(code, startX + 1, 80);
    ctx.fillStyle = P.terracottaDark;
    ctx.fillText(code, startX, 79);
    ctx.fillStyle = P.ink;
    ctx.fillText(shelter, startX + wCode + gap, 79);
    ctx.restore();
}

function drawLantern(ctx, x, y, t, offset) {
    const on = ((t + offset) % 2.2) < 1.8;
    rect(ctx, x, y - 6, 2, 4, P.woodDark);
    rect(ctx, x - 2, y - 2, 6, 2, P.woodDark);
    rect(ctx, x - 1, y, 4, 6, P.woodDark);
    rect(ctx, x, y + 1, 2, 4, on ? P.amber : P.amberDark);
    if (on) rect(ctx, x, y + 2, 1, 1, P.cream);
}

function drawFlowerPot(ctx, x, y, color, t, offset) {
    // Maceta de terracota
    rect(ctx, x - 8, y, 16, 4, P.terracotta);
    rect(ctx, x - 6, y + 4, 12, 9, P.terracottaDark);
    rect(ctx, x - 6, y + 4, 3, 9, P.terracotta);
    rect(ctx, x - 7, y + 12, 14, 2, P.woodDark);
    // Tallos y flores con vaivén por pasos
    const sway = [0, 1, 0, -1][Math.floor((t + offset) * 1.5) & 3];
    const stems = [
        { dx: -4, h: 14, c: color },
        { dx: 0, h: 19, c: P.amber },
        { dx: 4, h: 13, c: P.lilac }
    ];
    for (const stem of stems) {
        const topX = x + stem.dx + sway;
        const topY = y - stem.h;
        rect(ctx, x + stem.dx, topY, 1, stem.h, P.sage);
        rect(ctx, x + stem.dx + Math.sign(sway || 1) * 2, topY + 5, 2, 1, P.sageLight);
        rect(ctx, topX - 3, topY, 7, 4, stem.c);
        rect(ctx, topX - 1, topY - 2, 3, 8, stem.c);
        rect(ctx, topX - 1, topY + 1, 3, 2, P.amberDark);
    }
    // Hojas
    rect(ctx, x - 1, y - 6, 2, 6, P.sage);
    rect(ctx, x - 6, y - 5, 5, 2, P.sageLight);
    rect(ctx, x + 2, y - 7, 5, 2, P.sage);
}

function drawGarden(ctx, t) {
    // Flores dispersas en el césped (parpadeo muy sutil)
    const flowers = [
        [16, 154, P.amber], [38, 164, P.lilac], [52, 152, P.terracotta],
        [92, 166, P.cream], [212, 158, P.amber], [236, 168, P.lilac],
        [258, 152, P.terracotta], [286, 166, P.cream], [304, 152, P.amber]
    ];
    for (let i = 0; i < flowers.length; i++) {
        const [x, y, color] = flowers[i];
        const petal = (Math.floor(t * 1.2) + i) % 4 === 0 ? P.cream : color;
        rect(ctx, x, y, 1, 4, P.grassDark);
        rect(ctx, x - 1, y - 1, 3, 2, petal);
        rect(ctx, x, y - 2, 1, 4, petal);
        rect(ctx, x, y, 1, 1, P.amberDark);
    }

    // Macetas grandes junto a la fachada
    drawFlowerPot(ctx, 86, 140, P.terracotta, t, 0.2);
    drawFlowerPot(ctx, 236, 140, P.lilac, t, 0.8);

    // Mariposas pixeladas
    drawButterfly(ctx, 46, 128, t, 0, P.amber);
    drawButterfly(ctx, 286, 132, t, 1.4, P.lilac);
}

function drawButterfly(ctx, baseX, baseY, t, offset, color) {
    const x = Math.round(baseX + Math.sin(t * 0.9 + offset) * 14);
    const y = Math.round(baseY + Math.cos(t * 1.3 + offset) * 5);
    const wingsOpen = Math.floor(t * 6 + offset) % 2 === 0;
    rect(ctx, x + 4, y, 3, 2, color);
    rect(ctx, x, y - 1, 4, 3, color);
    if (wingsOpen) {
        rect(ctx, x - 1, y - 3, 3, 3, color);
        rect(ctx, x + 5, y - 3, 3, 3, color);
    }
    rect(ctx, x + 3, y, 2, 3, P.ink);
}

function drawScene(ctx, t) {
    drawSky(ctx, t);
    drawHills(ctx);
    drawGround(ctx);
    drawFence(ctx, 8, 58);
    drawFence(ctx, 262, 312);
    drawBuilding(ctx, t);
    drawGarden(ctx, t);
}

function renderFrame(timestamp) {
    if (!running || !startCtx) return;
    const t = (timestamp - startTime) / 1000;
    startCtx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    startCtx.clearRect(0, 0, W, H);
    drawScene(startCtx, t);
    frameId = requestAnimationFrame(renderFrame);
}

/**
 * Arranca o reanuda la animación de la pantalla de inicio.
 */
export function startStartScreen() {
    if (!startCanvas || !startCtx || running) return;
    running = true;
    startTime = performance.now();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        startCtx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        drawScene(startCtx, 0);
        return;
    }
    frameId = requestAnimationFrame(renderFrame);
}

/**
 * Pausa la animación (cuando la pantalla de inicio no está visible).
 */
export function pauseStartScreen() {
    running = false;
    if (frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
    }
}

/**
 * Inicializa el canvas de la pantalla de inicio y dibuja el primer fotograma.
 * @param {HTMLCanvasElement} canvas
 */
export function initStartScreen(canvas) {
    startCanvas = canvas;
    startCtx = canvas.getContext('2d');
    if (!startCtx) return;
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    startCtx.imageSmoothingEnabled = false;
    startCtx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    drawScene(startCtx, 0);
}
