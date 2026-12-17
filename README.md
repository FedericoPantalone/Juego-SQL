# SQL Quest: El Refugio

> Juego interactivo para aprender SQL desde cero, ambientado en un refugio de gatos.
> **Sin dependencias de terceros en runtime** — solo `sql.js` (MIT) servido localmente.
> Interfaz pixel art pastel dibujada por código: escena en canvas, editor dentro del monitor y carpeta de tarjetas de ayuda guardada en el navegador.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-passing-green.svg)]()

## Jugar en línea

**https://federicopantalone.github.io/Juego-SQL/**

*(Repo público con GitHub Pages activado en Settings → Pages → Branch: `master`)*

## Cómo jugar

1. **Elige dificultad** en las pestañas superiores (Básico → Intermedio → Avanzado → Experto).
2. **Sigue el flujo de cada caso**: Leo la **tarjeta de lección** (explicación + ejemplo) → leo la **historia** del cliente que llega al mostrador → voy a **practicar**.
3. **Programa en la computadora del refugio**: el editor SQL vive dentro de la pantalla del monitor, con el cliente esperando en el mostrador.
4. **Pide pistas** si te atascas: aparecen como otra tarjeta dentro de la escena y puedes pedir hasta 3 por caso, o ver la solución.
5. **Ejecuta tu consulta** con **Ejecutar** (o `Ctrl+Enter`).
6. **Si aciertas**: el cliente reacciona, ves la tabla de resultados, la explicación del concepto y pasas al siguiente caso.
7. **Si fallas**: recibes un mensaje amable (por ejemplo, "devuelve 7 filas, esperábamos 3") y puedes corregir.
8. **Explora los libros del refugio** (panel izquierdo): tablas `gatos`, `dueños`, `adopciones`, sus datos y la galería de gatos.
9. **Tu carpeta de ayuda**: las tarjetas de lección se guardan solas al verlas y las pistas al pedirlas. Ábrela con el botón **Carpeta** (o haciendo clic en la carpeta dibujada en la escena) para ver, filtrar o eliminar tarjetas. Todo persiste en `localStorage`.
10. **Tu progreso se guarda** automáticamente en el navegador, junto con las preferencias de música y efectos.

## Arquitectura

```
index.html          # Página principal (escena, tarjetas, monitor-editor, carpeta)
styles.css          # Pixel art pastel: paleta propia, biseles duros, animaciones steps()
src/
  app.js            # Orquestador principal (UI, eventos, flujo lección → historia → práctica)
  engine.js         # Wrapper sql.js + BD fresca por ejecución
  levels.js         # 20 casos definidos (lesson, story, task, solution, hints...)
  database.sql      # Esquema + 10 gatos, 6 dueños, 8 adopciones
  progress.js       # localStorage: progreso y preferencias de audio
  help-cards.js     # Tarjetas de lección/pista: construcción, carpeta y persistencia
  scene.js          # Escena pixel art 320x180 en canvas: mostrador, monitor, clientes, carpeta
  icons.js          # Iconos pixel art generados por código como data URL
  sprites.js        # Sprites de gatos 64x64 generados por código (Canvas)
  audio.js          # Música ambient 8-bit + SFX sintetizados (Web Audio API)
vendor/
  sql-wasm.js       # sql.js 1.17.0 (MIT) - runtime SQLite WASM (Node)
  sql-wasm.wasm     # Binario WASM
  sql-wasm-browser.js  # Variante navegador de sql.js
  sql-wasm-browser.wasm
  sql.js.LICENSE    # Licencia MIT de sql.js
tests/
  *.test.mjs        # Tests con node --test (motor, niveles, sprites, audio, tarjetas, estilo)
scripts/
  dev-server.mjs    # Servidor local simple
  check-assets.mjs  # Verifica regla de oro (sin URLs externas) y reglas de estilo
  prepare-pages.mjs # Prepara deploy a GitHub Pages
```

## Desarrollo local

```bash
# Instalar dependencias (solo sql.js para dev)
npm install

# Servidor de desarrollo
npm run dev
# Abre http://localhost:5173

# Tests
npm test

# Verificar regla de oro (sin recursos externos)
npm run check-assets

# Preparar para GitHub Pages
npm run prepare-pages
```

## Tests

```bash
npm test
```

Ejecuta:
- `engine.test.mjs` — motor SQL, comparación de resultados, errores amables
- `levels.test.mjs` — las 20 soluciones oficiales pasan validación
- `sprites.test.mjs` — sprites 64×64, coherencia color/pelaje, rasgos únicos
- `audio.test.mjs` — síntesis de tonos con OfflineAudioContext mock
- `audio-progress.test.mjs` — cambiar música/efectos no borra el progreso
- `help-cards.test.mjs` — tarjetas de lección/pista, carpeta y persistencia
- `style.test.mjs` — sin `border-radius`, sin emojis, sin recursos externos, paleta pastel

## Curriculum (20 casos)

| Dificultad | Casos | Conceptos |
|------------|-------|-----------|
| **Básico** | 1–5 | `SELECT *`, columnas, `AS`, `WHERE =`, `WHERE >`, `ORDER BY`, `LIMIT` |
| **Intermedio** | 6–10 | `LIKE`, `IN`, `BETWEEN`, `AND/OR`, `COUNT`, `GROUP BY` |
| **Avanzado** | 11–15 | `JOIN`, `HAVING`, `CASE`, subconsultas, `AVG` |
| **Experto** | 16–20 | `WITH` (CTE), `UNION`, `ROW_NUMBER() OVER`, caso final combinado |

## Arte y audio — 100% propio

- **Estética pixel art pastel**: paleta lila grisáceo, crema, rosa, azul, menta, oro y madera; bordes duros con bisel, sin `border-radius`; animaciones con `steps()`; iconos dibujados por código en `icons.js`.
- **Escena del refugio**: canvas 320×180 lógicos (960×540 internos) en `scene.js`; pared, ventana, estantes, mostrador, monitor, taza, gato dormido, carpeta y clientes que entran a pedir ayuda con burbuja de diálogo.
- **Escritorio del juego**: el editor SQL, la consola de resultados, la tarjeta de pista y la carpeta se muestran dentro de la pantalla del monitor; en móvil el editor pasa a ocupar todo el ancho.
- **Gatos**: 10 sprites únicos 64×64 generados por `sprites.js` (paleta por color, rasgos únicos, collar si adoptado). Sin archivos de imagen.
- **Música**: ambient 8-bit (~70 BPM, pentatónica, acordes lentos) sintetizada con Web Audio API en `audio.js`.
- **Efectos**: clic, éxito, error, pista, desbloqueo, entrada/salida de clientes — todos sintéticos.
- **Fuentes**: pila monospace del sistema, sin Google Fonts ni descargas.

## Licencias

- **Código del juego**: MIT (ver `LICENSE`)
- **sql.js** (vendor/): MIT (ver `vendor/sql.js.LICENSE` y `THIRD_PARTY_NOTICES.md`)
- **Datos, sprites, audio, textos**: Creados íntegramente para este proyecto, sin copyright de terceros.

## Deploy a GitHub Pages

1. Sube a un repo **público** (Pages gratis requiere repo público).
2. En Settings → Pages: **Source = "Deploy from a branch"**, **Branch = `master`** (o `main`), **Folder = "/ (root)"**.
3. La URL será: `https://<usuario>.github.io/<repo>/`
4. `npm run prepare-pages` verifica todos los archivos necesarios (incluidos `src/scene.js`, `src/icons.js`, `src/help-cards.js` y las variantes de navegador de sql.js) y crea `.nojekyll`.

## Contribuir

1. Fork → rama → PR.
2. Añade tests para nuevos niveles (`tests/levels.test.mjs`).
3. Ejecuta `npm test` y `npm run check-assets` antes de PR.
4. Respeta la regla de oro: **ningún recurso externo en runtime**.

## Mapa de funcionalidades

Ver `MAPA.md` para correspondencia archivo ↔ feature.