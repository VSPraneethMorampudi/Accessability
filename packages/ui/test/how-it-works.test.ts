import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { ICONS } from '../src/icon-paths';

// The pages are written by hand, so their copy of the icons could fall behind the panel's.
it.each(['', '-architecture'])('how-it-works%s.html shows the icons of the panel', (name) => {
  const html = readFileSync(
    resolve(__dirname, `../../../accessibility-widget/how-it-works${name}.html`),
    'utf8',
  );
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const symbols = [...doc.querySelectorAll('symbol[id^="i-"]')];
  expect(symbols.length).toBeGreaterThan(3);
  for (const s of symbols) {
    const [outline, tone] = ICONS[s.id.slice(2)] ?? [];
    const drawn = [...s.querySelectorAll('path')].map((p) => p.getAttribute('d'));
    expect(drawn, s.id).toEqual([tone, outline].filter(Boolean));
  }
});
