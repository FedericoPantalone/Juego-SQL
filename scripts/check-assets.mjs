/**
 * Verificador de regla de oro: ningún recurso externo (CDN, fuentes, imágenes de terceros).
 * Escanea HTML, CSS, JS en busca de URLs externas.
 */

import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

const EXTENSIONS = ['.html', '.css', '.js', '.mjs'];

// Reglas de estilo del proyecto: pixel art duro, sin emojis.
const STYLE_PATTERNS = [
    {
        name: 'border-radius prohibido (pixel art de bordes duros)',
        pattern: /border-radius\s*:/gi,
        extensions: ['.css']
    },
    {
        name: 'emoji prohibido',
        pattern: /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu,
        extensions: ['.html', '.css', '.js', '.mjs']
    },
    {
        name: '@import prohibido (sin recursos externos)',
        pattern: /@import\s+(?:url\s*\()?/gi,
        extensions: ['.css']
    }
];

// Patrones de URLs externas prohibidas
const EXTERNAL_PATTERNS = [
    // http(s):// en atributos src/href/url()
    /(?:src|href|url\s*\()\s*["']?https?:\/\//gi,
    // // (protocol-relative)
    /(?:src|href|url\s*\()\s*["']?\/\//gi,
    // data: URIs muy largas (posibles imágenes incrustadas de terceros) - permitir pequeñas
    /data:image\/[^;]+;base64,[A-Za-z0-9+/=]{2000,}/gi,
    // Google Fonts, CDNs conocidos
    /fonts\.googleapis\.com/gi,
    /cdn\.jsdelivr\.net/gi,
    /unpkg\.com/gi,
    /cdnjs\.cloudflare\.com/gi,
    /cdn\.tailwindcss\.com/gi,
];

// Excepciones permitidas (nuestros propios archivos locales referenciados con ruta relativa)
const ALLOWED_PATTERNS = [
    /vendor\/sql-wasm\.wasm/,
    /vendor\/sql-wasm\.js/,
    /src\/database\.sql/,
];

async function scanFile(filePath) {
    const content = await readFile(filePath, 'utf-8');
    const violations = [];

    for (const pattern of EXTERNAL_PATTERNS) {
        pattern.lastIndex = 0;
        let match;
        while ((match = pattern.exec(content)) !== null) {
            const matched = match[0];
            // Verificar si está en lista de permitidos
            const allowed = ALLOWED_PATTERNS.some(p => p.test(matched));
            if (!allowed) {
                const lineNum = content.substring(0, match.index).split('\n').length;
                violations.push({
                    file: filePath.replace(ROOT + '/', ''),
                    line: lineNum,
                    pattern: pattern.source,
                    match: matched.substring(0, 100)
                });
            }
        }
    }

    const extension = extname(filePath).toLowerCase();
    for (const rule of STYLE_PATTERNS) {
        if (!rule.extensions.includes(extension)) continue;
        const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
        let match;
        while ((match = regex.exec(content)) !== null) {
            const lineNum = content.substring(0, match.index).split('\n').length;
            violations.push({
                file: filePath.replace(ROOT + '/', ''),
                line: lineNum,
                pattern: rule.name,
                match: `${rule.name}: ${match[0].substring(0, 80)}`
            });
        }
    }
    return violations;
}

async function walkDir(dir, files = []) {
    const entries = await import('node:fs/promises').then(fs => fs.readdir(dir, { withFileTypes: true }));
    for (const entry of entries) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
                await walkDir(full, files);
            }
        } else if (EXTENSIONS.includes(extname(entry.name).toLowerCase())) {
            files.push(full);
        }
    }
    return files;
}

async function main() {
    console.log(' Verificando regla de oro: sin recursos de terceros...\n');

    const files = await walkDir(ROOT);
    let totalViolations = 0;

    for (const file of files) {
        const violations = await scanFile(file);
        if (violations.length > 0) {
            console.log(`ERROR ${file.replace(ROOT + '/', '')}`);
            for (const v of violations) {
                console.log(`   Línea ${v.line}: ${v.match}`);
            }
            totalViolations += violations.length;
        }
    }

    // Verificar que sql.js está en vendor y su licencia
    const vendorFiles = ['vendor/sql-wasm.js', 'vendor/sql-wasm.wasm', 'vendor/sql-wasm-browser.js', 'vendor/sql-wasm-browser.wasm', 'vendor/sql.js.LICENSE'];
    for (const f of vendorFiles) {
        try {
            await readFile(join(ROOT, f));
            console.log(`OK ${f} presente`);
        } catch {
            console.log(`AVISO  ${f} NO ENCONTRADO`);
        }
    }

    // Verificar LICENSE y THIRD_PARTY_NOTICES
    for (const f of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) {
        try {
            await readFile(join(ROOT, f));
            console.log(`OK ${f} presente`);
        } catch {
            console.log(`AVISO  ${f} NO ENCONTRADO`);
        }
    }

    console.log(`\n${totalViolations === 0 ? 'OK' : 'ERROR'} Total violaciones: ${totalViolations}`);

    if (totalViolations > 0) {
        process.exit(1);
    }
}

main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});