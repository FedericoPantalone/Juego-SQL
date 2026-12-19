# Mapa de funcionalidades - CODE SHELTER

> Correspondencia: **Feature de usuario ↔ Archivo(s) responsable(s)**

---

## Flujo principal de juego

| Feature | Archivo(s) | Función clave |
|---------|------------|---------------|
| Arranque app, binding de eventos, estado global | `src/app.js` | `initApp()`, `bindEvents()` |
| Pantalla de inicio pixel art animada | `src/start-screen.js` + `src/app.js` + `index.html` | `initStartScreen()`, `startStartScreen()`, `pauseStartScreen()`, `startGameFromStart()` (fundido `steps()`), `#start-screen`, `#start-canvas`, botones Jugar/Opciones |
| Popup de opciones globales | `index.html` + `styles.css` + `src/app.js` + `src/audio.js` + `src/progress.js` | `#settings-modal`, `openSettings()`, `closeSettings()`, `showSettingsSection()`, `renderSettingsDifficulty()`, `syncSettingsUi()`, `changeDifficulty()`; secciones Dificultad/Sonido/Pantalla; preferencias globales en `localStorage['sql-quest-progress']` |
| Selección de dificultad (pestañas) | `src/app.js` | `renderDifficultyTabs()`, click en `.diff-tab`, `changeDifficulty()` |
| Lista de casos por dificultad | `src/app.js` + `src/levels.js` | `renderLevelList()`, `getLevelsByDifficulty()` |
| Flujo Lección → Práctica | `src/app.js` | `selectLevel()`, `showLearningStep()`, `nextLearningStep()` (botón "A practicar →") |
| Progreso guardado (localStorage) | `src/progress.js` | `loadProgress()`, `saveProgress()`, `markSolved()` |
| Desbloqueo secuencial | `src/progress.js` | `getNextUnsolved()` |
| Estadísticas por dificultad | `src/app.js` + `src/progress.js` | `renderStats()`, `getDifficultyStats()` |
| Franja del caso activo | `src/app.js` | `renderCaseHeader()` |

---

## Casos (niveles)

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Definición de 20 casos | `src/levels.js` | `LEVELS`: id, difficulty, title, character, concept, lesson, story, task, explanation, hints[3], solution, orderMatters, expectedColumns, etc. |
| Validación de respuesta | `src/levels.js` | `validateLevel()` → ejecuta SQL del usuario + solución, `compareResults()` |
| Comparación de resultados | `src/engine.js` (reexportada en `src/levels.js`) | `compareResults()` (sin orden salvo `orderMatters`); textos sin distinguir mayúsculas/minúsculas |
| Errores SQL amables | `src/engine.js` | `friendlyError()` traduce errores SQLite |
| Pistas escalonadas | `src/app.js` | `showNextHint()` usa `level.hints[hintIndex]` |
| Ver solución | `src/app.js` | `showSolution()` vuelca `level.solution` en el editor |
| Explicación al acertar | `src/app.js` | `runUserQuery()` muestra `level.concept` + `level.explanation` y la tabla de resultados |

---

## Tarjetas de ayuda y carpeta

| Feature | Archivo(s) | Función clave |
|---------|------------|---------------|
| Separar explicación y ejemplo de una lección | `src/help-cards.js` | `splitLesson(lesson, fallbackExample)` |
| Elegir ejemplo SQL de una pista | `src/help-cards.js` | `pickHintExample(hint, fallback)` |
| Construir tarjeta de lección | `src/help-cards.js` | `buildLessonCard(level)` — id `lesson-{id}`, cabecera azul |
| Construir tarjeta de pista | `src/help-cards.js` | `buildHintCard(level, hintIndex, hint)` — id `hint-{id}-{n}`, cabecera lila |
| Derivar apunte breve del concepto | `src/help-cards.js` | `deriveNote(concept)` → `{ term, summary }` (p. ej. `WHERE` / "Filtrar filas") |
| Construir apunte de caso resuelto | `src/help-cards.js` | `buildNoteCard(level)` — id `note-{id}`, `type: 'note'`, estilo cuaderno dorado, solo lectura |
| Persistencia de la carpeta | `src/help-cards.js` | `loadCards()`, `saveCard()`, `removeCard()` (ignora notas), `isCardSaved()`, `clearCards()` en `localStorage['sql-quest-help-cards']` |
| Consultas por tipo y contadores | `src/help-cards.js` | `getCardsByType()` (notas ordenadas por caso), `getCardCounts()` → `{ lesson, hint, note, total }` |
| Auto-guardado de lección al verla | `src/app.js` | `ensureLessonCardSaved()` + `pulseFolder()` + toast |
| Auto-guardado de pista al pedirla | `src/app.js` | `showNextHint()` → `saveCard()` + `showHintCard()` |
| Apunte al resolver el caso | `src/app.js` | `runUserQuery()` → `buildNoteCard()` + `saveCard()` + toast "Función anotada en Mis apuntes" |
| Tarjeta de lección sobre la escena | `index.html`, `styles.css`, `src/app.js` | `#lesson-box`, `renderLessonCard()`, ancha y alta, sin scroll interno |
| Vistas internas del monitor | `index.html`, `styles.css`, `src/app.js` | `#monitor-ui` contiene las pestañas `#monitor-tabs` (Editor, Casos, Libros, Gatos, Progreso) y las `.monitor-view`: `#practice-box`, `#monitor-info-casos`, `#monitor-info-libros`, `#monitor-info-gatos`, `#monitor-info-progreso`, `#hint-card`, `#folder-overlay` y `#db-viewer`; `showMonitorView(view)` y `monitorView` controlan qué vista se ve y el estado `Escape` |
| Tabs de información del monitor | `index.html`, `styles.css`, `src/app.js` | `#monitor-info-casos` (contiene `#level-list`), `#monitor-info-libros` (`#schema-panel`/`#schema-content`), `#monitor-info-gatos` (`#cat-gallery`) y `#monitor-info-progreso` (`#stats-basico`..`#stats-experto`); vistas `casos`/`libros`/`gatos`/`progreso` |
| Tarjeta de pista dentro de la pantalla | `index.html`, `styles.css`, `src/app.js` | `#hint-card`, `showHintCard()`, `hideHintCard()` (vista `monitorView = 'hint'`) |
| Carpeta con pestañas Lecciones/Pistas/Mis apuntes | `index.html`, `styles.css`, `src/app.js` | `openFolder(tab)`, `closeFolder()`, `renderFolder()`, `deleteCard()`, `#folder-tab-note`, `.notes-list` / `.note-item` (vista `monitorView = 'folder'`) |
| Visor de base de datos en el monitor | `index.html`, `styles.css`, `src/app.js` | `#db-viewer`, `#view-db-btn`, `openDbViewer()`, `closeDbViewer()`, `renderDbViewerTable()` (pestañas `gatos`/`duenos`/`adopciones`, cierre con X o `Esc`, vista `monitorView = 'db'`) |
| Indicador de tarjetas guardadas | `src/app.js` + `src/help-cards.js` | `updateFolderCounts()` |
| Aviso breve (toast) | `src/app.js` | `showToast()` |
| Desbloqueo de audio en el primer clic | `src/app.js` + `src/audio.js` | `onUserInteraction()` |

---

## Escena pixel art y clientes

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Escena del refugio en canvas | `src/scene.js` | `initScene(canvas)`, escena lógica 320×180 (canvas 960×540), bucle `animate()` |
| Habitación y mostrador | `src/scene.js` | `drawRoom()`, `drawCounter()`: pared, ventana, estantes, cartel «AYUDA», luces, taza, gato dormido (sin marcos de fotos en la pared derecha) |
| Computadora / monitor ampliado | `src/scene.js` | `drawComputer()`: cuerpo `(70,3,236,130)` y pantalla `(78,12,220,112)`; el editor real es el overlay DOM `#monitor-ui` sobre esa pantalla |
| Periféricos | `src/scene.js` | `drawKeyboard()` (carcasa trapezoidal, filas de teclas, barra espaciadora y bloque numérico), `drawMouse()` (ovalado por filas, rueda y botones), `drawPeripherals()` entre monitor y carpeta |
| Carpeta dibujada y hotspot | `src/scene.js` + `src/app.js` + `styles.css` | `drawFolder()` en el escritorio (`x≈278,y≈133`), `pulseFolder()`, `#folder-hotspot` (`left:86.9%; top:73.9%`) |
| Clientes que llegan al mostrador | `src/scene.js` | `startClientEntrance(character, { story, task })`, `startClientExit()`, `CLIENT_DATA`; `drawClient()` los dibuja grandes y detallados (peinado, ropa, accesorio y reacción) |
| Burbuja interactiva del cliente | `src/scene.js` | `bubbleMode` (`alert` `!` → `story` → `task` → `closed`/`reaction`), `advanceClientBubble()`, `closeClientBubble()`, X dibujada y `getScenePoint()` para hit-testing; `!` y «¡Gracias!» arriba a la izquierda (`maxBubbleW=110`), historia y tarea ancladas abajo sobre el escritorio (`bottomAligned`, `bottomY=175`, `maxBubbleW=220`) |
| Interacción con ratón en la escena | `src/scene.js` | `handleSceneClick()`, `handleSceneMove()` (cursor pointer sobre cliente/X), listeners en `initScene()` |
| Reacción de éxito | `src/scene.js` | `startClientReaction()` (corazoncitos + burbuja "¡Gracias!") |
| Burbuja de diálogo | `src/scene.js` | `drawSpeechBubble()`, `drawClientBubble()`, `cleanDialogue()`, `wrapLines()` (se dibuja por delante del monitor; `bottomAligned`/`bottomY` la anclan abajo con cola superior izquierda) |
| Modos de escena | `src/scene.js` | `setSceneMode('idle'\|'story'\|'practice'\|'success')`, `getSceneMode()` |
| Ciclo de vida | `src/scene.js` | `clearClient()`, `stopScene()`, `getSceneCanvas()`, `resetScene()` |

---

## Base de datos

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Esquema + datos semilla | `src/database.sql` | 3 tablas: `gatos(7 cols)`, `duenos(4)`, `adopciones(4)` — 10 gatos, 6 dueños, 8 adopciones |
| Mayúsculas/minúsculas en la BD | `src/database.sql` | `COLLATE NOCASE` en `gatos.color`, `gatos.fecha_llegada`, `duenos.telefono`, `adopciones.fecha`; sensibles: `gatos.nombre`, `duenos.nombre`, `duenos.ciudad` |
| Motor SQL (sql.js WASM) | `src/engine.js` | `initEngine()` carga WASM local (variante navegador o Node), `runQuery()` clona la BD fresca por ejecución |
| Aislamiento de consultas | `src/engine.js` | Cada `runQuery` usa `new SQL.Database(baseDbBytes)` |
| Comparación de resultados | `src/engine.js` | `compareResults()`, `rowsEqual()` (tolera 0.001 en números y compara textos sin distinguir mayúsculas) |

---

## Sprites e iconos pixel art

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Generador de gatos 64×64 | `src/sprites.js` | `generateCatSprite(cat, size)` — Canvas, `imageSmoothingEnabled=false` |
| Paletas por color de pelaje | `src/sprites.js` | `PALETTES`: negro, naranja, blanco, gris, atigrado (4 tonos) |
| Rasgos únicos por gato | `src/sprites.js` | `CAT_TRAITS[1..10]` (ojos, orejas, bigotes, patrón, cola) |
| Collar si está adoptado | `src/sprites.js` | Chapita dorada en el sprite |
| Caché de sprites | `src/sprites.js` | `Map` indexado por `id-color-adoptado-size` |
| Iconos de interfaz | `src/icons.js` | `generateIcon(name, size)`, `getIconDataURL(name, size)`, `injectIcons()` — data URLs PNG generadas por código |
| Galería y ficha de gatos | `src/app.js` | `renderCatGallery()`, `openCatModal()`, `closeCatModal()` |

---

## Audio (Web Audio API)

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Inicialización | `src/audio.js` | `initAudio()` crea `AudioContext`, `masterGain`, `musicGain`, `sfxGain` |
| Música generativa | `src/audio.js` | `startMusic()` → `scheduleNextBar()` (~70 BPM, pentatónica) |
| SFX sintetizados | `src/audio.js` | `playClick`, `playSuccess`, `playError`, `playHint`, `playUnlock`, `playClientEnter`, `playClientExit` |
| Preferencias de audio | `src/audio.js` + `src/progress.js` | `getAudioPrefs()`, `setMusicEnabled()`, `setSfxEnabled()`, `setMusicVolume()`, `setSfxVolume()`; conservan el resto del progreso global en `sql-quest-progress` |
| Política de autoplay | `src/audio.js` + `src/app.js` | `onUserInteraction()` en el primer clic |

---

## Interfaz de usuario (pixel art pastel)

| Feature | Archivo | Detalle |
|---------|---------|---------|
| Layout general | `index.html` + `styles.css` | Cabecera con marca CODE SHELTER, logo BD con ojos y cola, pestañas de dificultad y botón Opciones; columna única de juego (sin sidebar) con escenario y franja del caso; Casos/Libros/Gatos/Progreso viven en pestañas dentro del monitor |
| Pantalla de inicio | `index.html` + `styles.css` + `src/start-screen.js` | `#start-screen` a pantalla completa con `#start-canvas` (fachada del refugio, nubes, mascotas en ventanas, cartel CODE SHELTER), botones Jugar/Opciones y fundido de salida con `steps()` |
| Popup de opciones | `index.html` + `styles.css` + `src/app.js` | `#settings-modal` con ventana amarilla, botones naranjas, texto grueso centrado y menú lateral; la pantalla de inicio queda visible de fondo aunque se abra desde el juego |
| Vista amplia | `styles.css` + `src/app.js` | `body.wide-view` amplía `.main` sin `max-width`; preferencia global `wideView` |
| Paleta y estilo | `styles.css` | Fondo `#2E2B3A`, panel `#3B374D`, papel `#FFF6E9`, rosa `#F7B7C9`, azul `#A8D8EA`, lila `#C9B6E4`, menta `#B8E6D2`, oro `#FFD9A0`; sin `border-radius`; animaciones `steps()`; `image-rendering: pixelated` |
| Escenario 16:9 | `index.html` + `styles.css` | `#stage` con `#scene-canvas`, tarjetas, `#monitor-ui` (vistas internas), hotspot de carpeta y toast |
| Pantalla del monitor | `index.html` + `styles.css` + `src/app.js` | `#monitor-ui` (`left:24.4%; top:6.7%; width:68.8%; height:62.2%`) contiene las `.monitor-view` (`#practice-box`, `#hint-card`, `#folder-overlay`, `#db-viewer`); en lección solo se muestra si hay una vista abierta |
| Editor dentro del monitor | `index.html` + `styles.css` + `src/app.js` | `#practice-box` (`.monitor-view.practice-view`) con `#sql-editor`, `Ctrl+Enter` ejecuta; botón `#view-db-btn` ("Ver BD") |
| Tabla de resultados | `src/app.js` + `styles.css` | `buildTableHtml()` reutilizado por `renderResultTable()` y por el visor de BD |
| Tarjeta de lección | `index.html` + `styles.css` + `src/app.js` | `#lesson-box` (cabecera azul), botón "A practicar →", más grande y sin scroll |
| Panel de esquema | `src/app.js` | `renderSchema()`, `renderSchemaTable()`, `renderDataPreview()` |
| Modal ficha de gato | `src/app.js` + `styles.css` | `#cat-modal`, sprite 256px |
| Responsive | `styles.css` | ≤1180px una sola columna; ≤980px ajustes de escena y pestañas; ≤720px editor a ancho completo, canvas 16:9 (oculto en práctica), pista/carpeta/visor BD dentro de `#monitor-ui` (sin `position: fixed`), modal de opciones apilado y pestañas del monitor compactas |
| Accesibilidad | `index.html` + `styles.css` | `aria-label`, `aria-selected`, `role`, `:focus-visible`, `sr-only` |

---

## Tests

| Feature | Archivo | Qué verifica |
|---------|---------|--------------|
| Motor SQL | `tests/engine.test.mjs` | `runQuery`, `compareResults` real (textos sin distinguir mayúsculas), `friendlyError` |
| 20 soluciones válidas | `tests/levels.test.mjs` | Cada `level.solution` pasa `validateLevel`; `COLLATE NOCASE` y nombres propios sensibles a mayúsculas; story/task en primera persona y tareas compactas |
| Sprites | `tests/sprites.test.mjs` | Canvas 64×64, coherencia color, rasgos únicos, paletas |
| Audio | `tests/audio.test.mjs` | `initAudio`, `playTone`, SFX con mock `AudioContext` |
| Audio y progreso | `tests/audio-progress.test.mjs` | Cambiar música/efectos no borra casos resueltos |
| Tarjetas y apuntes | `tests/help-cards.test.mjs` | Separar explicación/ejemplo, construir tarjetas y notas (`deriveNote`, `buildNoteCard`), guardar, listar, eliminar (notas no), tolerar datos corruptos |
| Estilo pixel art pastel | `tests/style.test.mjs` | Sin `border-radius`, sin emojis, sin recursos externos, paleta, `steps()`, tarjetas sin scroll, vistas dentro de `#monitor-ui` y estructura del escenario (sin `#story-box`, con `#db-viewer`, `#folder-tab-note`, `#view-db-btn`) |

---

## Scripts y utilidades

| Script | Propósito |
|--------|-----------|
| `scripts/dev-server.mjs` | Servidor HTTP estático local (puerto 5173) |
| `scripts/check-assets.mjs` | Regla de oro: detecta URLs externas y recursos de terceros; además valida reglas de estilo (sin `border-radius`, sin emojis, sin `@import`) |
| `scripts/prepare-pages.mjs` | Crea `.nojekyll` y verifica todos los archivos esenciales para GitHub Pages |

---

## Documentación y legal

| Archivo | Contenido |
|---------|-----------|
| `README.md` | Cómo jugar, arquitectura, desarrollo, deploy, licencias |
| `MAPA.md` | Este archivo (feature ↔ archivo) |
| `LICENSE` | MIT para código del juego |
| `THIRD_PARTY_NOTICES.md` | Aviso legal de sql.js (MIT) |
| `vendor/sql.js.LICENSE` | Licencia original de sql.js |
| `package.json` | Metadatos, scripts, devDependency sql.js@1.17.0 |

---

## Dependencias externas (solo build)

| Paquete | Versión | Uso | Licencia |
|---------|---------|-----|----------|
| `sql.js` | 1.17.0 | `vendor/sql-wasm.js/.wasm` y variante navegador `vendor/sql-wasm-browser.js/.wasm` | MIT |

> **Ninguna dependencia en runtime**. Los archivos WASM/JS de sql.js se sirven desde `/vendor/` localmente.

---

## Deploy GitHub Pages

1. Repo **público** → Settings → Pages → Source: "Deploy from a branch", Branch: `master`, Folder: `/ (root)`.
2. `.nojekyll` evita que Jekyll ignore archivos y carpetas.
3. URL: `https://federicopantalone.github.io/Juego-SQL/`
