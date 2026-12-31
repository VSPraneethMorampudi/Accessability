// Copies self-hosted font files into dist/fonts so the widget never fetches from a font CDN.
// Both fonts are SIL Open Font License 1.1, from @fontsource:
//   Atkinson Hyperlegible (Braille Institute) - the "Clear" font
//   OpenDyslexic (Abbie Gonzalez)             - the "Dyslexia-friendly" font
// Devanagari and other Indic text falls back to the system's Noto / Nirmala UI fonts.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'dist', 'fonts');
mkdirSync(out, { recursive: true });
const require = createRequire(import.meta.url);

const FONTS = [
  [
    '@fontsource/atkinson-hyperlegible',
    [
      'atkinson-hyperlegible-latin-400-normal.woff2',
      'atkinson-hyperlegible-latin-700-normal.woff2',
    ],
  ],
  ['@fontsource/opendyslexic', ['opendyslexic-latin-400-normal.woff2']],
];

const copied = [];
let missing = false;
for (const [pkg, files] of FONTS) {
  let dir;
  try {
    dir = join(dirname(require.resolve(`${pkg}/package.json`)), 'files');
  } catch {
    console.error(`[copy-fonts] ${pkg} is not installed`);
    missing = true;
    continue;
  }
  for (const f of files) {
    if (!existsSync(join(dir, f))) {
      console.error(`[copy-fonts] ${pkg} has no ${f}`);
      missing = true;
      continue;
    }
    copyFileSync(join(dir, f), join(out, f));
    copied.push(f);
  }
  const license = readdirSync(join(dir, '..')).find((n) => /^LICEN[CS]E/i.test(n));
  if (license) copyFileSync(join(dir, '..', license), join(out, `${pkg.split('/')[1]}-${license}`));
}
console.log(`[copy-fonts] ${copied.join(', ')} -> dist/fonts`);
// The page stylesheet references these exact files: a missing one would 404 for every visitor.
if (missing) process.exit(1);
