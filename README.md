# SQL Quest: El Refugio 🐱

> Juego interactivo para aprender SQL desde cero, ambientado en un refugio de gatos.
> **Sin dependencias de terceros en runtime** — solo `sql.js` (MIT) servido localmente.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-passing-green.svg)]()

## 🎮 Jugar en línea

**https://federicopantalone.github.io/Juego-SQL/**

*(Requiere hacer público el repo y activar GitHub Pages en Settings → Pages → Branch: main)*

## 📖 Cómo jugar

1. **Elige dificultad** en las pestañas superiores (Básico → Intermedio → Avanzado → Experto).
2. **Lee la consigna**: un personaje del refugio te pide algo ("Marta necesita ver todos los gatos negros").
3. **Explora los libros** (panel izquierdo): mira las tablas `gatos`, `dueños`, `adopciones` y sus datos.
4. **Escribe tu consulta SQL** en el editor y pulsa **▶ Ejecutar** (o `Ctrl+Enter`).
5. **Si aciertas**: ves la explicación del concepto y pasas al siguiente caso.
6. **Si fallas**: recibes una pista amable ("devolviste 7 filas, esperábamos 3") y puedes pedir hasta 3 pistas o ver la solución.
7. **Tu progreso se guarda** automáticamente en el navegador.

## 🏗️ Arquitectura

```
index.html          # Página principal
styles.css          # Estilos (fuentes del sistema, sin frameworks)
src/
  app.js            # Orquestador principal (UI, eventos, flujo)
  engine.js         # Wrapper sql.js + BD fresca por ejecución
  levels.js         # 20 casos definidos (consigna, solución, pistas)
  database.sql      # Esquema + 10 gatos, 6 dueños, 8 adopciones
  progress.js       # localStorage: progreso, preferencias audio
  sprites.js        # Pixel art 64x64 generado por código (SVG/Canvas)
  audio.js          # Música ambient 8-bit + SFX sintetizados (Web Audio API)
vendor/
  sql-wasm.js       # sql.js 1.17.0 (MIT) - runtime SQLite WASM
  sql-wasm.wasm     # Binario WASM
  sql.js.LICENSE    # Licencia MIT de sql.js
tests/
  *.test.mjs        # Tests con node --test (motor, niveles, sprites, audio)
scripts/
  dev-server.mjs    # Servidor local simple
  check-assets.mjs  # Verifica regla de oro (sin URLs externas)
  prepare-pages.mjs # Prepara deploy a GitHub Pages
```

## 🛠️ Desarrollo local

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

## 🧪 Tests

```bash
npm test
```

Ejecuta:
- `engine.test.mjs` — motor SQL, comparación de resultados, errores amables
- `levels.test.mjs` — las 20 soluciones oficiales pasan validación
- `sprites.test.mjs` — sprites 64×64, coherencia color/pelaje, rasgos únicos
- `audio.test.mjs` — síntesis de tonos con OfflineAudioContext mock

## 📚 Curriculum (20 casos)

| Dificultad | Casos | Conceptos |
|------------|-------|-----------|
| **Básico** | 1–5 | `SELECT *`, columnas, `AS`, `WHERE =`, `WHERE >`, `ORDER BY`, `LIMIT` |
| **Intermedio** | 6–10 | `LIKE`, `IN`, `BETWEEN`, `AND/OR`, `COUNT`, `GROUP BY` |
| **Avanzado** | 11–15 | `JOIN`, `HAVING`, `CASE`, subconsultas, `AVG` |
| **Experto** | 16–20 | `WITH` (CTE), `UNION`, `ROW_NUMBER() OVER`, caso final combinado |

## 🎨 Arte y audio — 100% propio

- **Pixel art**: 10 gatos únicos 64×64 generados por `sprites.js` (paleta por color, rasgos únicos, collar si adoptado). Sin archivos de imagen.
- **Música**: Ambient 8-bit (~70 BPM, pentatónica, acordes lentos, variaciones) sintetizada con Web Audio API en `audio.js`.
- **Efectos**: Click, éxito (arpejo), error (bloop), pista, desbloqueo — todos sintéticos.
- **Fuentes**: Sistema (`system-ui`), sin Google Fonts ni descargas.

## ⚖️ Licencias

- **Código del juego**: MIT (ver `LICENSE`)
- **sql.js** (vendor/): MIT (ver `vendor/sql.js.LICENSE` y `THIRD_PARTY_NOTICES.md`)
- **Datos, sprites, audio, textos**: Creados íntegramente para este proyecto, sin copyright de terceros.

## 📦 Deploy a GitHub Pages

1. Sube a un repo **público** (Pages gratis requiere repo público).
2. En Settings → Pages: **Source = "Deploy from a branch"**, **Branch = "main"**, **Folder = "/ (root)"**.
3. La URL será: `https://<usuario>.github.io/<repo>/`
4. El archivo `.nojekyll` evita que Jekyll ignore carpetas que empiezan por `_`.

## 🤝 Contribuir

1. Fork → rama → PR.
2. Añade tests para nuevos niveles (`tests/levels.test.mjs`).
3. Ejecuta `npm test` y `npm run check-assets` antes de PR.
4. Respeta la regla de oro: **ningún recurso externo en runtime**.

## 🗺️ Mapa de funcionalidades

Ver `MAPA.md` para correspondencia archivo ↔ feature.