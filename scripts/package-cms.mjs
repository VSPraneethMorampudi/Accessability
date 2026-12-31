// Copies the built widget files (and SRI hashes, fonts) into the WordPress, Drupal and Shopify
// packages, then zips nothing: each CMS has its own release flow (see docs/integrations).
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'packages', 'widget', 'dist');
if (!existsSync(join(dist, 'a11yw.js'))) {
  console.error('[package-cms] run `pnpm build` first');
  process.exit(1);
}
const files = ['a11yw.js', 'a11yw-loader.js', 'integrity.json'];
const targets = [
  { dir: join(root, 'packages', 'wordpress', 'a11y-widget', 'assets', 'js'), fonts: true },
  { dir: join(root, 'packages', 'drupal', 'a11yw', 'js', 'vendor'), fonts: true },
  {
    dir: join(root, 'packages', 'shopify', 'extensions', 'a11yw-embed', 'assets'),
    fonts: true,
    flatFonts: true,
  },
];
for (const t of targets) {
  mkdirSync(t.dir, { recursive: true });
  for (const f of files) cpSync(join(dist, f), join(t.dir, f));
  if (t.fonts && existsSync(join(dist, 'fonts'))) {
    // Shopify theme assets can't have sub-folders.
    cpSync(join(dist, 'fonts'), t.flatFonts ? t.dir : join(t.dir, 'fonts'), { recursive: true });
  }
  console.log(`[package-cms] -> ${t.dir.replace(root, '.')}`);
}
