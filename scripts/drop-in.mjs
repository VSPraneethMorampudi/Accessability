// Writes the ready-made folder that people copy into their website: accessibility-widget/
// It is committed, so nobody who only wants to use the widget needs Node, npm or a build.
// README.md, LICENSES.txt and the pages how-it-works* in that folder are written by hand;
// everything else comes from here.
import { createHash } from 'node:crypto';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'packages', 'widget', 'dist');
const out = join(root, 'accessibility-widget');
const { version } = JSON.parse(
  readFileSync(join(root, 'packages', 'widget', 'package.json'), 'utf8'),
);

const read = (name) => {
  const js = readFileSync(join(dist, name), 'utf8')
    .replace(/\n?\/\/# sourceMappingURL=.*\s*$/, '')
    .trimEnd();
  // Anything in front of the wrapper would become a global variable on every site.
  if (!js.startsWith('(function(){'))
    throw new Error(`[drop-in] ${name} has code outside its wrapper`);
  // Old websites use old character sets. Plain ASCII reads the same in all of them.
  if (/[^\n\x20-\x7e]/.test(js)) throw new Error(`[drop-in] ${name} is not plain ASCII`);
  return js;
};
const banner = (text) =>
  `/*! Accessibility widget v${version}. ${text} MIT licence, see LICENSES.txt. */\n`;

const widget = `${banner('Loaded by accessibility.js.')}${read('a11yw.js')}\n`;
// New content, new address: browsers never keep using an old copy after the folder was replaced.
const build = createHash('sha256').update(widget).digest('hex').slice(0, 8);
const start = read('accessibility.js').replace('__BUILD__', build);
if (!start.includes(build)) throw new Error('[drop-in] accessibility.js has no __BUILD__ mark');

writeFileSync(join(out, 'a11yw.js'), widget);
writeFileSync(
  join(out, 'accessibility.js'),
  `${banner('Link to this file and nothing else.')}${start}\n`,
);
rmSync(join(out, 'fonts'), { recursive: true, force: true });
cpSync(join(dist, 'fonts'), join(out, 'fonts'), { recursive: true });
console.log(`[drop-in] accessibility-widget/ is ready to copy (v${version}, build ${build})`);
