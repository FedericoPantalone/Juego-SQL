# SQL Quest: El Refugio

> Juego interactivo para aprender SQL desde cero, ambientado en un refugio de gatos.
> **Sin dependencias de terceros en runtime** — solo `sql.js` (MIT) servido localmente.
> Interfaz pixel art pastel dibujada por código: escena en canvas, monitor ampliado con el editor y las vistas internas (BD, pista y carpeta), tarjetas sin scroll y ayuda guardada en el navegador.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-passing-green.svg)]()

## Jugar en línea

**https://federicopantalone.github.io/Juego-SQL/**

*(Repo público con GitHub Pages activado en Settings → Pages → Branch: `master`)*

## Cómo jugar

1. **Elige dificultad** en las pestañas superiores (Básico → Intermedio → Avanzado → Experto).
2. **Sigue el flujo de cada caso**: lee la **tarjeta de lección** (explicación + ejemplo) y pulsa **A practicar →**.
3. **Habla con el cliente**: cada cliente cuenta su caso en primera persona: al llegar muestra un `!`, haces clic en el cliente para leer su **historia** y otro clic muestra la **tarea** concreta. La burbuja tiene una **X** para cerrarla; si la cierras, al volver a hacer clic en el cliente reaparece la tarea. La historia y la tarea aparecen en una burbuja abajo, sobre el escritorio, para no tapar la cara del cliente; el `!` y el «¡Gracias!» van arriba a la izquierda.
4. **Programa en la computadora del refugio**: el editor SQL vive dentro de la pantalla del monitor, con el cliente esperando en el mostrador.
5. **Consulta la base de datos**: el botón **Ver BD** del monitor abre un visor dentro de la pantalla con pestañas `gatos`, `duenos` y `adopciones`, todas las filas y scroll de tabla (se cierra con la X o con `Esc`).
6. **Pide pistas** si te atascas: aparecen como tarjeta dentro de la pantalla del monitor (no como ventana aparte) y puedes pedir hasta 3 por caso, o ver la solución. Las tarjetas de lección, pista y carpeta son más grandes, usan fuente ajustada y no tienen scroll interno.
7. **Ejecuta tu consulta** con **Ejecutar** (o `Ctrl+Enter`).
8. **Si aciertas**: el cliente reacciona, ves la tabla de resultados, la explicación del concepto y pasas al siguiente caso. Además se anota la función en **Mis apuntes**.
9. **Si fallas**: recibes un mensaje amable (por ejemplo, "devuelve 7 filas, esperábamos 3") y puedes corregir. Las respuestas de texto valen en mayúsculas o minúsculas (`color`, `fecha_llegada`, `telefono`, `adopciones.fecha` usan `COLLATE NOCASE`); los nombres propios (`gatos.nombre`, `duenos.nombre`, `duenos.ciudad`) sí distinguen mayúsculas.
10. **Explora los libros del refugio** (panel izquierdo): tablas `gatos`, `dueños`, `adopciones`, sus datos y la galería de gatos.
11. **Tu carpeta de ayuda**: las tarjetas de lección se guardan solas al verlas, las pistas al pedirlas y cada caso resuelto añade un apunte de solo lectura en **Mis apuntes** (término + resumen breve derivado del concepto, p. ej. `WHERE` / «Filtrar filas»). Ábrela con el botón **Carpeta** (o haciendo clic en la carpeta dibujada en la escena). Todo persiste en `localStorage`.
12. **Tu progreso se guarda** automáticamente en el navegador, junto con las preferencias de música y efectos.

## Arquitectura

```
index.html          # Página principal (escena, tarjetas, monitor-editor, carpeta)
styles.css          # Pixel art pastel: paleta propia, biseles duros, animaciones steps()
src/
  app.js            # Orquestador principal (UI, eventos, flujo lección → práctica, visor BD)
  engine.js         # Wrapper sql.js + BD fresca por ejecución + compareResults
  levels.js         # 20 casos definidos (lesson, story, task, solution, hints...)
  database.sql      # Esquema + 10 gatos, 6 dueños, 8 adopciones (COLLATE NOCASE en textos)
  progress.js       # localStorage: progreso y preferencias de audio
  help-cards.js     # Tarjetas de lección/pista y notas "Mis apuntes": construcción y persistencia
  scene.js          # Escena pixel art 320x180 en canvas: mostrador, monitor, clientes, burbuja, carpeta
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
- `engine.test.mjs` — motor SQL, comparación de resultados (insensible a mayúsculas en textos), errores amables
- `levels.test.mjs` — las 20 soluciones oficiales pasan validación; `COLLATE NOCASE`, nombres propios sensibles a mayúsculas y textos de historia/tarea en primera persona y compactos
- `sprites.test.mjs` — sprites 64×64, coherencia color/pelaje, rasgos únicos
- `audio.test.mjs` — síntesis de tonos con OfflineAudioContext mock
- `audio-progress.test.mjs` — cambiar música/efectos no borra el progreso
- `help-cards.test.mjs` — tarjetas de lección/pista, apuntes de solo lectura, carpeta y persistencia
- `style.test.mjs` — sin `border-radius`, sin emojis, sin recursos externos, paleta pastel, tarjetas sin scroll, vistas dentro de `#monitor-ui` y estructura del escenario

## Curriculum (20 casos)

| Dificultad | Casos | Conceptos |
|------------|-------|-----------|
| **Básico** | 1–5 | `SELECT *`, columnas, `AS`, `WHERE =`, `WHERE >`, `ORDER BY`, `LIMIT` |
| **Intermedio** | 6–10 | `LIKE`, `IN`, `BETWEEN`, `AND/OR`, `COUNT`, `GROUP BY` |
| **Avanzado** | 11–15 | `JOIN`, `HAVING`, `CASE`, subconsultas, `AVG` |
| **Experto** | 16–20 | `WITH` (CTE), `UNION`, `ROW_NUMBER() OVER`, caso final combinado |

## Arte y audio — 100% propio

- **Estética pixel art pastel**: paleta lila grisáceo, crema, rosa, azul, menta, oro y madera; bordes duros con bisel, sin `border-radius`; animaciones con `steps()`; iconos dibujados por código en `icons.js`.
- **Escena del refugio**: canvas 320×180 lógicos (960×540 internos) en `scene.js`; pared, ventana, estantes, mostrador, monitor ampliado, teclado trapezoidal con teclas y bloque numérico, ratón ovalado, taza, gato dormido, carpeta de ayuda sobre el escritorio, cartel «AYUDA» y clientes que entran a pedir ayuda. Los clientes se dibujan grandes y con rasgos propios (peinado, ropa y accesorio: tabla, carpeta, corbata con gafas o identificación). La burbuja del cliente avanza con clics (`!` → historia → tarea) y se puede cerrar con su X; la historia y la tarea se anclan abajo, sobre el escritorio, para no tapar la cara del cliente.
- **Escritorio del juego**: el editor SQL, la consola de resultados, la tarjeta de pista, el visor de la base de datos y la carpeta se muestran dentro de la pantalla del monitor ampliado; en móvil el editor pasa a ocupar todo el ancho y la pista, carpeta y BD siguen dentro del monitor (ya no son overlays fijos). Las tarjetas de lección, pista y guardadas no tienen scroll interno; solo la lista de la carpeta hace scroll si acumula muchísimas tarjetas.
- **Gatos**: 10 sprites únicos 64×64 generados por `sprites.js` (ojos con forma, bigotes, hocico, orejas triangulares, paletas claras y collar dorado si adoptado). Sin archivos de imagen.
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