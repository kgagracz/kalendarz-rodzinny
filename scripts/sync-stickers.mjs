// Kopiuje wybrane naklejki (Twemoji SVG) z node_modules do public/stickers.
// Dopisuje width/height do <svg>, żeby obrazy miały stały rozmiar w każdej przeglądarce.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', '@twemoji', 'svg');
const out = join(root, 'public', 'stickers');
const catalog = JSON.parse(readFileSync(join(root, 'src', 'stickers', 'catalog.json'), 'utf8'));

mkdirSync(out, { recursive: true });
const missing = [];
let copied = 0;
for (const code of new Set(catalog.flatMap((c) => c.items))) {
  const file = join(src, `${code}.svg`);
  if (!existsSync(file)) {
    missing.push(code);
    continue;
  }
  const svg = readFileSync(file, 'utf8').replace('<svg ', '<svg width="512" height="512" ');
  writeFileSync(join(out, `${code}.svg`), svg);
  copied++;
}
if (missing.length) {
  console.error(`Brak naklejek w @twemoji/svg: ${missing.join(', ')}`);
  process.exit(1);
}
console.log(`Naklejki: skopiowano ${copied} plików do public/stickers`);
