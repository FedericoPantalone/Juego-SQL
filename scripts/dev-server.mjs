/**
 * Servidor de desarrollo simple con recarga manual.
 * Sirve archivos estáticos y maneja módulos ES.
 */

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.wasm': 'application/wasm',
    '.json': 'application/json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon'
};

const server = createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    let path = url.pathname;

    // SPA fallback para rutas sin extensión
    if (!extname(path) && path !== '/') {
        path = '/index.html';
    }
    if (path === '/') path = '/index.html';

    const filePath = join(ROOT, path);

    try {
        const data = await readFile(filePath);
        const ext = extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
    } catch (err) {
        if (err.code === 'ENOENT') {
            // Fallback a index.html para rutas de la app
            if (!extname(path)) {
                try {
                    const data = await readFile(join(ROOT, 'index.html'));
                    res.writeHead(200, { 'Content-Type': MIME['.html'] });
                    res.end(data);
                    return;
                } catch {}
            }
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not found');
        } else {
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('Server error');
        }
    }
});

const PORT = process.env.PORT || 5173;
server.listen(PORT, () => {
    console.log(`🚀 Dev server en http://localhost:${PORT}`);
    console.log(`   Sirviendo desde: ${ROOT}`);
});