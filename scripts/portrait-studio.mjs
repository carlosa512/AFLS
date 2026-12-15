// Bundle only the portrait editor. No game entry point, site, or network dependency.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const { outputFiles } = await build({
  entryPoints: ['scripts/portrait-studio.tsx'],
  bundle: true,
  jsx: 'automatic',
  minify: true,
  write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.jpg': 'dataurl' },
});
const css = readFileSync('scripts/portrait-studio.css', 'utf8');
const code = outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const file = process.argv.slice(2).find((arg) => arg !== '--review') ?? 'portrait-studio.html';
writeFileSync(
  file,
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sunday Ink · AFLS portrait studio</title><meta name="claude:search" content="A portrait editor for an American football management game. Pick a club, role and face settings to draw a cartoon player or staff portrait in a team-coloured circle, compare it with an original render, and save the look."><style>${css}</style><body><main id="studio"${process.argv.includes('--review') ? ' data-view="review"' : ''}></main><script>${code}</script></body></html>`,
);
console.log('Wrote ' + file);
