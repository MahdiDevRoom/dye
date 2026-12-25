import fs from 'node:fs/promises';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const outdir = path.join(root, 'dist');

const banner = `/**
 * @name dye
 * @version 1.0.0
 * @author MahdiDevRoom
 * @license MIT
 * @see https://github.com/MahdiDevRoom/dye
 */`;

console.log('Cleaning dist directory...');

await fs.rm(outdir, {
  recursive: true,
  force: true,
});

await fs.mkdir(outdir, {
  recursive: true,
});

console.log('Building Dye...');

const result = await Bun.build({
  entrypoints: [ path.join(root, 'src/index.ts') ],
  outdir,
  target: 'node',
  format: 'esm',
  dts: true,
  banner,
  external: ['ansi'],
});

if (!result.success) {
  console.error('\nBuild failed:\n');
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

console.log('\n  Build completed successfully!  \n');

for (const output of result.outputs) {
  console.log(`→ ${path.relative(root, output.path)}`);
}