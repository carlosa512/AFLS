import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

/**
 * Each entry point loads first in a fresh process. The engine has import cycles (generate.ts and offseason/draft.ts
 * among them), so what is initialized when a top-level line runs depends on which module is entered first, and
 * vitest's loader doesn't reproduce the scripts' order. Top-level reads across a cycle belong in a leaf module.
 */
const ENTRIES = [
  'generate',
  'offseason/draft',
  'league',
  'inbox',
  'coaching',
  'college',
  'collegeBoard',
  'watch',
  'draftNotes',
];

describe('module load order', () => {
  for (const entry of ENTRIES) {
    it(`${entry} loads first in a fresh process`, () => {
      const code = `import('./src/engine/${entry}.ts').then(()=>console.log('loaded')).catch(e=>{console.log('ERR '+e.message);process.exit(1)})`;
      let out = '';
      try {
        out = execFileSync('npx', ['tsx', '-e', code], {
          cwd: process.cwd(),
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
        });
      } catch (e) {
        out = String((e as { stdout?: string }).stdout ?? e);
      }
      expect(out).toContain('loaded');
    }, 60000);
  }
});
