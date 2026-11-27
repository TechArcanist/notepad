// Builds app.js from the files in src/ (in name order) inside one private scope.
// Run: npm run build   (or: node build.mjs)
// Edit the files in src/, never app.js directly: it is overwritten on every build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(root, 'src');
const parts = fs.readdirSync(dir).filter(f => /^\d+-.*\.js$/.test(f)).sort();
if (!parts.length) throw new Error('No source files in src/');

const out = [
  '/* NotePad Studio: free notes and whiteboard. MIT licence. */',
  '/* Built from src/ by build.mjs. Edit the files in src/, then run: npm run build */',
  '(function () {',
  "'use strict';",
  ''
];
for (const f of parts) out.push(fs.readFileSync(path.join(dir, f), 'utf8').replace(/\n+$/, ''), '');
out.push('})();', '');

fs.writeFileSync(path.join(root, 'app.js'), out.join('\n'));
console.log('Built app.js from ' + parts.length + ' files: ' + parts.join(', '));

// Copy just the website files into dist/ (what Netlify publishes), so tests, sources and tooling stay private.
const SITE = ['index.html', 'about.html', 'app.js', 'styles.css', 'sw.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'icon-maskable-512.png', 'apple-touch-icon.png', 'og-image.png', 'vendor', 'screens'];
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
for (const f of SITE) { const from = path.join(root, f); if (fs.existsSync(from)) fs.cpSync(from, path.join(dist, f), { recursive: true }); }
console.log('Copied website files to dist/');
