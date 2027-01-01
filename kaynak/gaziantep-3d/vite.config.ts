import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
/** Biçem sayfanın içine gömülür ve oyun sıradan bir betik olarak bağlanır: dış dosya gecikse bile ekran beyaz kalmaz. */
const embed: Plugin = { name: 'gom', closeBundle() {
  const css = readdirSync('dist/assets').find((k) => k.endsWith('.css')); if (!css) return; const text = readFileSync(`dist/assets/${css}`, 'utf8').replace(/url\(["']?(?:\.\/)?(?=[\w-]+\.woff)/g, (m) => m.replace(/\.\/$/, '') + './assets/').trim();
  let src = '', h = readFileSync('dist/index.html', 'utf8').replace(/\s*<link rel="stylesheet"[^>]*>/, ''); h = h.replace(/\s*<script[^>]*src="([^"]+)"[^>]*><\/script>/, (_m, s: string) => { src = s; return ''; }); if (!src) throw new Error('oyun betiği bulunamadı');
  writeFileSync('dist/index.html', h.replace('</head>', () => `<style>${text}</style>\n</head>`).replace('</body>', () => `<script defer src="${src}"></script>\n</body>`)); rmSync(`dist/assets/${css}`);
} };
export default defineConfig({ root: 'client', base: './', plugins: [embed], build: { outDir: '../dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 1200, modulePreload: false, cssCodeSplit: false, rollupOptions: { output: { format: 'iife' } } }, worker: { format: 'es' } });
