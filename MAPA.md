# Mapa de funcionalidades — SQL Quest: El Refugio

> Correspondencia: **Feature de usuario ↔ Archivo(s) responsable(s)**

---

## 🎮 Flujo principal de juego

| Feature | Archivo(s) | Función clave |
|---------|------------|---------------|
| Arranque app, binding eventos, estado global | `src/app.js` | `initApp()`, `bindEvents()` |
| Selección dificultad (tabs) | `src/app.js` | `renderDifficultyTabs()`, click en `.diff-tab` |
| Lista de niveles por dificultad | `src/app.js` + `src/levels.js` | `renderLevelList()`, `getLevelsByDifficulty()` |
| Progreso guardado (localStorage) | `src/progress.js` | `loadProgress()`, `saveProgress()`, `markSolved()` |
| Desbloqueo secuencial | `src/progress.js` | `getNextUnsolved()` |
| Estadísticas por dificultad | `src/app.js` + `src/progress.js` | `renderStats()`, `getDifficultyStats()` |

---

## 📝 Casos (niveles)

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Definición de 20 casos | `src/levels.js` | Array `LEVELS` con: id, difficulty, title, character, prompt, solution, concept, explanation, hints[3], orderMatters, expectedColumns, expectedRowCount |
| Validación de respuesta | `src/levels.js` | `validateLevel()` → ejecuta SQL usuario + solución, `compareResults()` |
| Comparación de resultados | `src/engine.js` + `src/levels.js` | `compareResults()` (order-insensitive salvo `orderMatters`) |
| Errores SQL amables | `src/engine.js` | `friendlyError()` traduce errores SQLite |
| Pistas escalonadas | `src/app.js` | `showNextHint()` usa `level.hints[hintIndex]` |
| Ver solución | `src/app.js` | `showSolution()` vuelca `level.solution` en editor |
| Explicación al acertar | `src/app.js` | `runUserQuery()` muestra `level.concept` + `level.explanation` |

---

## 🗄️ Base de datos

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Esquema + datos semilla | `src/database.sql` | 3 tablas: `gatos(7 cols)`, `duenos(4)`, `adopciones(4)` — 10 gatos, 6 dueños, 8 adopciones |
| Motor SQL (sql.js WASM) | `src/engine.js` | `initEngine()` carga WASM, `runQuery()` clona BD fresca por ejecución |
| Aislamiento consultas destructivas | `src/engine.js` | Cada `runQuery` usa `new SQL.Database(baseDbBytes)` |

---

## 🎨 Pixel art (sprites)

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Generador 64×64 | `src/sprites.js` | `generateCatSprite(cat, size)` — Canvas, `imageSmoothingEnabled=false` |
| Paletas por color | `src/sprites.js` | `PALETTES` (4 tonos: negro, naranja, blanco, gris, atigrado) |
| Rasgos únicos por gato | `src/sprites.js` | `CAT_TRAITS[1..10]` (ojos, orejas, bigotes, patrón, cola) |
| Collar si adoptado | `src/sprites.js` | Dibuja chapita dorada en y≈31-33 |
| Caché de sprites | `src/sprites.js` | `Map` keyed by `id-color-adoptado-size` |
| Iconos dueños/adopciones | `src/sprites.js` | `generateDuenoSprite()`, `generateAdoptionSprite()` |
| Galería gatos | `src/app.js` | `renderCatGallery()`, `openCatModal()` (256px) |
| Coherencia visual-datos | `src/app.js` + `sprites.js` | Sprite deriva de `cat.color` y `cat.adoptado` |

---

## 🔊 Audio (Web Audio API)

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Inicialización lazy | `src/audio.js` | `initAudio()` crea `AudioContext`, `masterGain`, `musicGain`, `sfxGain` |
| Música generativa | `src/audio.js` | `startMusic()` → `scheduleNextBar()` cada ~857ms (70 BPM) |
| Progresión armónica | `src/audio.js` | `CHORD_PROGRESSION` I–vi–IV–V pentatónica, bajo + pad + melodía + arpegio |
| Variación melódica | `src/audio.js` | `pickMelodyNote()` rota notas del acorde + vecinas |
| SFX sintetizados | `src/audio.js` | `playClick`, `playSuccess`, `playError`, `playHint`, `playUnlock` |
| Preferencias usuario | `src/audio.js` + `src/progress.js` | `setMusicEnabled`, `setSfxEnabled` guardan en localStorage |
| Autoplay policy | `src/audio.js` + `src/app.js` | `onUserInteraction()` en primer `click` en `body` |

---

## 🖥️ Interfaz de usuario

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Layout (header, sidebar, main) | `index.html` + `styles.css` | CSS Grid, responsive (sidebar colapsable <1024px) |
| Editor SQL | `index.html` + `styles.css` | `<textarea>` monospace, `Ctrl+Enter` ejecuta |
| Tabla de resultados | `src/app.js` | `renderResultTable()` genera `<table>` dinámico |
| Panel esquema (tabs) | `src/app.js` | `renderSchema()`, `renderSchemaTable()`, `renderDataPreview()` |
| Modal ficha gato | `src/app.js` | `openCatModal()` fetch datos + sprite 256px |
| Tema claro/oscuro | `styles.css` | `@media (prefers-color-scheme: dark)` |
| Accesibilidad | `index.html` + `styles.css` | `aria-label`, `:focus-visible`, contraste, `role` |

---

## 🧪 Tests

| Feature | Archivo | Qué verifica |
|---------|---------|--------------|
| Motor SQL | `tests/engine.test.mjs` | `runQuery`, `compareResults`, `friendlyError` |
| 20 soluciones válidas | `tests/levels.test.mjs` | Cada `level.solution` pasa `validateLevel` |
| Sprites | `tests/sprites.test.mjs` | Canvas 64×64, coherencia color, rasgos únicos, paletas |
| Audio | `tests/audio.test.mjs` | `initAudio`, `playTone`, SFX con mock `AudioContext` |

---

## 📦 Scripts y utilidades

| Script | Propósito |
|--------|-----------|
| `scripts/dev-server.mjs` | Servidor HTTP estático (ES modules, SPA fallback) |
| `scripts/check-assets.mjs` | Escanea HTML/CSS/JS buscando URLs externas (regla de oro) |
| `scripts/prepare-pages.mjs` | Crea `.nojekyll`, verifica archivos esenciales para Pages |

---

## 📄 Documentación y legal

| Archivo | Contenido |
|---------|-----------|
| `README.md` | Cómo jugar, arquitectura, desarrollo, deploy, licencias |
| `MAPA.md` | Este archivo (feature ↔ archivo) |
| `LICENSE` | MIT para código del juego |
| `THIRD_PARTY_NOTICES.md` | Aviso legal de sql.js (MIT) |
| `vendor/sql.js.LICENSE` | Licencia original de sql.js |
| `package.json` | Metadatos, scripts, devDependency sql.js@1.17.0 |

---

## 🔗 Dependencias externas (solo build)

| Paquete | Versión | Uso | Licencia |
|---------|---------|-----|----------|
| `sql.js` | 1.17.0 | `vendor/sql-wasm.js`, `vendor/sql-wasm.wasm` (copiados en `postinstall` implícito) | MIT |

> **Ninguna dependencia en runtime**. Los archivos WASM/JS de sql.js se sirven desde `/vendor/` localmente.

---

## 🚀 Deploy GitHub Pages

1. Repo **público** → Settings → Pages → Source: "Deploy from a branch", Branch: `main`, Folder: `/ (root)`.
2. `.nojekyll` evita que Jekyll ignore `_vendor` etc.
3. URL: `https://federicopantalone.github.io/Juego-SQL/`