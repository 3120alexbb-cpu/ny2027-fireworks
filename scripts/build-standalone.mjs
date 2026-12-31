import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const css = read('src/styles.css');
const stripEsm = (code) =>
  code
    .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '')
    .replace(/\bexport\s+(?=(const|function|class)\b)/g, '');

const bundledJs = [
  stripEsm(read('src/config.js')),
  stripEsm(read('src/audio.js')),
  stripEsm(read('src/fireworks.js')),
  stripEsm(read('src/poster.js')),
  stripEsm(read('src/app.js')),
].join('\n\n');

const html = read('index.html')
  .replace(
    '<link rel="stylesheet" href="./src/styles.css" />',
    `<style>\n${css}\n</style>`,
  )
  .replace(
    '<script type="module" src="./src/app.js"></script>',
    `<script>\n(() => {\n${bundledJs}\n})();\n</script>`,
  );

const outDir = path.join(ROOT, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'ny2027-standalone.html');
fs.writeFileSync(outFile, html, 'utf8');
console.log(`Built ${outFile} (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`);
