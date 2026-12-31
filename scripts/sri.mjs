// Generates Subresource Integrity hashes for the script-tag files and writes:
//   packages/widget/dist/integrity.json  - machine-readable hashes
//   packages/widget/dist/snippet.html    - copy-paste tags for site owners
// Govt sites self-host these files; the hash still guards against tampering on the server or CDN.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'packages', 'widget', 'dist');
const { version } = JSON.parse(
  readFileSync(join(root, 'packages', 'widget', 'package.json'), 'utf8'),
);

const files = ['a11yw-loader.js', 'a11yw.js'];
const out = { version, algorithm: 'sha384', files: {} };
for (const f of files) {
  const p = join(dist, f);
  if (!existsSync(p)) {
    console.error(`[sri] missing ${f}; run the build first`);
    process.exit(1);
  }
  out.files[f] = `sha384-${createHash('sha384').update(readFileSync(p)).digest('base64')}`;
}
writeFileSync(join(dist, 'integrity.json'), JSON.stringify(out, null, 2) + '\n');

const snippet = `<!-- Universal Accessibility Widget v${version}. Self-host these files; the hashes pin this exact build. -->
<!-- In <head>, after your stylesheets: -->
<script src="/a11yw/v${version}/a11yw-loader.js" integrity="${out.files['a11yw-loader.js']}" crossorigin="anonymous"></script>
<!-- Before </body> (or in <head> with defer): -->
<script src="/a11yw/v${version}/a11yw.js" integrity="${out.files['a11yw.js']}" crossorigin="anonymous" data-preset="gov" data-statement-url="/accessibility-statement" defer></script>
`;
writeFileSync(join(dist, 'snippet.html'), snippet);
console.log(`[sri] v${version}`);
for (const [f, h] of Object.entries(out.files)) console.log(`  ${f}  ${h}`);
