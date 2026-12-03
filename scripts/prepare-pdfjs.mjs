import { cp, mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const racine = dirname(require.resolve('pdfjs-dist/package.json'));
const { version } = JSON.parse(await readFile(join(racine, 'package.json'), 'utf8'));
const destination = resolve('public', 'pdfjs', version);
await mkdir(destination, { recursive: true });
for (const dossier of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
  await cp(join(racine, dossier), join(destination, dossier), { recursive: true });
}
await cp(join(racine, 'legacy/build/pdf.worker.min.mjs'), join(destination, 'pdf.worker.min.mjs'));
await cp(join(racine, 'LICENSE'), join(destination, 'LICENSE'));
console.log(`Lecteur PDF local préparé (${version}).`);
