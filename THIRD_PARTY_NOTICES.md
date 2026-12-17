# Avisos de terceros — SQL Quest: El Refugio

Este proyecto incluye el siguiente componente de terceros:

## sql.js (SQLite compilado a WebAssembly)

- **Versión**: 1.17.0
- **Repositorio**: https://github.com/sql-js/sql.js
- **Licencia**: MIT
- **Archivos incluidos en `vendor/`**:
  - `sql-wasm.js` (wrapper JavaScript)
  - `sql-wasm.wasm` (binario WebAssembly)
  - `sql.js.LICENSE` (licencia original)

### Licencia MIT de sql.js

```
MIT License

Copyright (c) 2014-2023 sql.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## Componentes propios (sin licencia de terceros)

Todo lo siguiente ha sido creado íntegramente para este proyecto y **no contiene código, assets, datos, fuentes ni diseños de terceros**:

- Código fuente en `src/` (app, engine, levels, database, progress, sprites, audio)
- Estilos en `styles.css`
- HTML en `index.html`
- Datos semilla en `src/database.sql` (10 gatos, 6 dueños, 8 adopciones — inventados)
- Sprites pixel art generados por `src/sprites.js` (matrices de píxeles en código)
- Música y efectos sintetizados por `src/audio.js` (Web Audio API)
- Tests en `tests/`
- Scripts en `scripts/`
- Documentación (`README.md`, `MAPA.md`)

Estos componentes propios se distribuyen bajo la **licencia MIT del proyecto** (ver `LICENSE`).

---

## Verificación automática

El script `npm run check-assets` escanea todo el código fuente (HTML, CSS, JS) en busca de referencias a recursos externos (CDNs, URLs `http(s)://`, fuentes Google, etc.) y **falla si encuentra alguna**. Esto garantiza que la regla de oro ("todo de uso libre, sin terceros en runtime") se cumple automáticamente en cada build.