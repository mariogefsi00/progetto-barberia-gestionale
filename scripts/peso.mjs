// Somma il peso gzip di JS e CSS di produzione; fallisce oltre 250 KB.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const dir = 'dist/assets';
let tot = 0;
for (const f of readdirSync(dir).filter((f) => /\.(js|css)$/.test(f))) tot += gzipSync(readFileSync(`${dir}/${f}`)).length;
const kb = (tot / 1024).toFixed(1);
console.log(`peso gzip JS+CSS: ${kb} KB (limite 250 KB)`);
if (tot > 250 * 1024) process.exit(1);
