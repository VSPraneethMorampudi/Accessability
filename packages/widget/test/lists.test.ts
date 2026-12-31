import { readFileSync } from 'node:fs';
import { ALL_FEATURES, FEATURE_KEYS, PROFILES } from '@a11yw/core';
import { describe, expect, it } from 'vitest';

/** The text between two markers of a file, so a name elsewhere in the file doesn't count. */
function part(file: string, from: string, to: string): string {
  const text = readFileSync(file, 'utf8');
  const start = text.indexOf(from);
  expect(start, `"${from}" in ${file}`).toBeGreaterThan(-1);
  return text.slice(start, text.indexOf(to, start));
}
const names = (text: string) => [...text.matchAll(/['`](\w+)['`]/g)].map((m) => m[1]!).sort();

// The plugins, the proxy and the reference can't import the list, so they keep a copy.
describe('copies of the list of settings are complete', () => {
  // Voice commands are off unless a site asks for them, and the filter strength belongs to the filter.
  const offered = ALL_FEATURES.filter((f) => f !== 'voiceCommands' && f !== 'colourStrength');

  it('WordPress and Drupal let a site turn off every setting', () => {
    const wp = 'packages/wordpress/a11y-widget/includes/class-a11yw-settings.php';
    expect(names(part(wp, 'const FEATURES', ');'))).toEqual([...offered].sort());
    expect(
      names(part('packages/drupal/a11yw/src/Form/SettingsForm.php', 'const FEATURES', '];')),
    ).toEqual([...offered].sort());
  });

  it('the proxy counts everything the widget can report', () => {
    const counted = names(part('packages/tts-proxy/src/handler.ts', 'const EVENT_FEATURES', ']);'));
    expect(counted).toEqual(['profile', ...FEATURE_KEYS].sort());
  });

  it('the reference names every feature and every set', () => {
    const doc = 'docs/api/configuration.md';
    expect(names(part(doc, 'Feature ids:', '\n'))).toEqual([...ALL_FEATURES].sort());
    expect(names(part(doc, 'Profile ids:', '\n'))).toEqual(PROFILES.map((p) => p.id).sort());
  });
});
