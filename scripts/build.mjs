import { build } from 'esbuild';
import { mkdir, readFile, readdir, copyFile } from 'node:fs/promises';
const methodology = Object.fromEntries(await Promise.all(
  (await readdir('docs/methodology')).filter(name => /^\d{2}_.+\.md$/.test(name))
    .map(async name => [name.slice(0, 2), await readFile('docs/methodology/' + name, 'utf8')])
));
await mkdir('dist/server', { recursive: true });
try {
  await mkdir('dist/.openai', { recursive: true });
  await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
const archivePreflight = await build({
  entryPoints: ['src/archive-preflight.mjs'], bundle: true, write: false,
  format: 'iife', platform: 'browser', target: 'es2022',
});
await build({
  entryPoints: ['src/worker.mjs'], bundle: true, outfile: 'dist/server/index.js',
  format: 'esm', platform: 'browser', target: 'es2022',
  loader: { '.html': 'text', '.css': 'text', '.client': 'text' },
  define: {
    __METHODOLOGY__: JSON.stringify(JSON.stringify(methodology)),
    __ARCHIVE_PREFLIGHT__: JSON.stringify(archivePreflight.outputFiles[0].text),
  },
});
