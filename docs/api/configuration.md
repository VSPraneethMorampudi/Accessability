# Configuration and runtime API

Most websites don't need this page. They copy the [accessibility-widget](../../accessibility-widget) folder, paste one line and are done; the [guide in the folder](../../accessibility-widget/README.md) covers the common choices. Here is everything else.

## Ways to configure

**In the line you paste.** Add `data-*` attributes to it:

```html
<script
  src="/accessibility-widget/accessibility.js"
  data-preset="gov"
  data-languages="hi,en"
  data-statement-url="/accessibility-statement"
  data-report-url="mailto:webmaster@example.gov.in"
  data-disable="textMagnifier,soundAlerts"
  data-side="left"
></script>
```

For anything not covered by an attribute, put JSON in `data-config`. Individual attributes override it.

`accessibility.js` re-applies the visitor's saved settings before the page is painted, then loads `a11yw.js` from its own folder without holding up the page. If the line is on a page twice, the first one counts.

**Two tags instead of one.** Use these if you pin every file with an integrity hash. The files are in `packages/widget/dist` after `pnpm build`, and `snippet.html` there has both tags with their hashes:

```html
<!-- in <head>, after your stylesheets -->
<script src="/a11yw/a11yw-loader.js"></script>
<!-- before </body> -->
<script src="/a11yw/a11yw.js" data-preset="gov" defer></script>
```

All attributes go on the second tag. Only `data-exclude`, `data-text-size-mode`, `data-font-base` and `data-nonce` also go on the first, because it needs them before the page is painted.

**JavaScript.**

```ts
import { init } from '@a11yw/widget';
const widget = init({
  preset: 'commercial',
  features: { readAloud: { engine: 'cloud', endpoint: '/a11yw-tts/v1/tts' } },
});
```

`init()` is idempotent: a second call returns the running instance. It's also SSR-safe: on the server it returns an inert instance.

To call `init()` yourself when you use a script tag, add `data-auto-init="false"` and then use `window.A11yWidget.init({...})`.

## Options

| Option                | `data-` attribute                          | Type, default                               | Notes                                                                                                                                                                                 |
| --------------------- | ------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `preset`              | `data-preset`                              | `'gov' \| 'commercial'`, `'commercial'`     | Gov forces analytics and voice commands off, requires a same-origin TTS proxy and uses the UX4G theme. On pages that don't say their language, the panel opens in Hindi               |
| `lang`                | `data-lang`                                | `'auto'` or a code, `'auto'`                | `auto` follows `<html lang>`. The user's choice in the panel wins                                                                                                                     |
| `languages`           | `data-languages`                           | `string[]`, preset                          | Comma list. Only languages with strings are kept                                                                                                                                      |
| `position.side`       | `data-side`                                | `'left' \| 'right'`, `'right'`              | Visitors can move the button to the other side                                                                                                                                        |
| `position.bottom`     | `data-bottom`                              | px, `24`                                    | Clamped to 0–400                                                                                                                                                                      |
| `position.sideOffset` | `data-side-offset`                         | px, `24`                                    | Clamped to 0–400                                                                                                                                                                      |
| `features`            | `data-disable`, `data-enable`              | map of feature to boolean                   | All on except `voiceCommands`. Unknown names produce a warning                                                                                                                        |
| `features.readAloud`  | `data-tts-endpoint`                        | `true` or `{ engine, endpoint }`            | `engine: 'cloud'` needs your proxy URL                                                                                                                                                |
| `profiles`            | `data-profiles`                            | `'all' \| ProfileId[] \| false`, `'all'`    | The ready-made sets on the Main tab. `data-profiles="false"` leaves them out                                                                                                          |
| `theme`               | `data-theme`, `data-accent`, `data-radius` | `'default' \| 'ux4g' \| { accent, radius }` | An accent below 4.5:1 on white is rejected with a warning                                                                                                                             |
| `strings`             | `data-config` only                         | `{ [lang]: { [key]: string } }`             | Override or add any string, or a whole language                                                                                                                                       |
| `statementUrl`        | `data-statement-url`                       | URL                                         | A link at the end of the Main tab. http(s) only                                                                                                                                       |
| `reportUrl`           | `data-report-url`                          | URL                                         | "Report a problem". http(s) or mailto                                                                                                                                                 |
| `feedbackUrl`         | `data-feedback-url`                        | URL                                         | "Tell us how these options work for you", at the end of the Main tab. http(s) or mailto. Add `?from=widget` so your form knows where the visitor came from                            |
| `aboutUrl`            | `data-about-url`                           | URL or `false`                              | "How this works, and why", at the end of the Main tab. With `accessibility.js` it is the page in the same folder, `how-it-works.html`. Otherwise there is no link unless you name one |
| `translate`           | `data-translate`                           | CSS selector or `false`, Bhashini's button  | The page's own language switch. "Change page language" on the Main tab leads to it and opens it. Not shown on pages where no such element can be seen. `false` leaves the entry out   |
| `shortcut`            | `data-shortcut`                            | string or `false`, `'Alt+Shift+A'`          | Matched on `KeyboardEvent.code`                                                                                                                                                       |
| `analytics`           | `data-analytics-endpoint`                  | `false \| { endpoint }`, `false`            | Anonymous counts only. Ignored in gov                                                                                                                                                 |
| `textSizeMode`        | `data-text-size-mode`                      | `'auto' \| 'rem' \| 'zoom'`, `'auto'`       | `auto` measures every page and picks the way that works there. See [ADR-010](../architecture/decisions.md)                                                                            |
| `exclude`             | `data-exclude`                             | CSS selector                                | Regions the colour and image controls leave alone (maps, charts, video)                                                                                                               |
| `fontBase`            | `data-font-base`                           | URL, `<script dir>/fonts/`                  | Where the font files are self-hosted                                                                                                                                                  |
| `storage`             | `data-storage="memory"`                    | `'local' \| 'memory' \| StorageAdapter`     | Adapter for WebViews and native bridges                                                                                                                                               |
| `nonce`               | `data-nonce`                               | string                                      | Only for the `<style>` fallback on old browsers                                                                                                                                       |

Feature ids: `textSize`, `font`, `boldText`, `lineHeight`, `textSpacing`, `shortLines`, `textMagnifier`, `contrast`, `saturation`, `colourFilter`, `colourStrength`, `highlightLinks`, `highlightHeadings`, `readerView`, `readingGuide`, `focusMode`, `pauseAnimation`, `hideImages`, `readAloud`, `captions`, `captionsBelow`, `muteSound`, `soundAlerts`, `pageStructure`, `bigTargets`, `bigCursor`, `focusOutline`, `voiceCommands`, `skipLink`.

`skipLink` adds a "Skip to main content" link only when the page has none among its first links. Turn it off with `data-disable="skipLink"` if your page already handles this differently.

Profile ids: `lowVision`, `screenReader`, `senior`, `dyslexia`, `adhd`, `motor`, `seizure`, `colourBlind`.

## Runtime API

```ts
const w = init(config);
await w.ready; // lazy modules for saved settings are applied

w.open();
w.close();
w.open('colour'); // on one tab: main, text, colour, reading, audio or navigation
w.get(); // Readonly<Settings>
w.set('textSize', 150); // validated; invalid values are ignored with a warning
w.reset();
const off = w.on('change', ({ settings, changed, source }) => {});
w.on('open', () => {});
w.on('close', () => {});
w.on('destroy', () => {});
w.config; // ResolvedConfig
w.destroy(); // removes the UI, classes, stylesheet and listeners; settings stay saved
```

`source` is one of `user`, `profile`, `undo`, `reset`, `sync` (another tab), `init` or `api`.

Also exported: `getInstance()`, `onInstanceChange(fn)`, `configFromDataset(dataset)` and `version`.

## Settings (saved format, schema `v: 1`)

| Key                                                                                                                                                                                                                      | Values                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `textSize`                                                                                                                                                                                                               | 100, 125, 150, 175, 200                                                                                                           |
| `lineHeight`                                                                                                                                                                                                             | 0 (site default), 1.5, 1.8, 2                                                                                                     |
| `textSpacing`                                                                                                                                                                                                            | 0–3                                                                                                                               |
| `font`                                                                                                                                                                                                                   | `off`, `readable`, `dyslexia`                                                                                                     |
| `contrast`                                                                                                                                                                                                               | `off`, `dark`, `light`, `peach`, `invert`                                                                                         |
| `saturation`                                                                                                                                                                                                             | `off`, `low`, `high`, `mono`                                                                                                      |
| `colourFilter`                                                                                                                                                                                                           | `off`, `protanopia`, `deuteranopia`, `tritanopia`                                                                                 |
| `colourStrength`                                                                                                                                                                                                         | `full`, `mild` (half the correction, for colour-weak vision)                                                                      |
| `captions`                                                                                                                                                                                                               | `off`, `large`, `yellow`, `xl`                                                                                                    |
| `bigCursor`                                                                                                                                                                                                              | `off`, `black`, `white`                                                                                                           |
| `hideImages`                                                                                                                                                                                                             | `off`, `decorative`, `all`                                                                                                        |
| `readingGuide`                                                                                                                                                                                                           | `off`, `bar`, `mask`                                                                                                              |
| `ttsRate`                                                                                                                                                                                                                | 0.75, 1, 1.25, 1.5                                                                                                                |
| `hidden`                                                                                                                                                                                                                 | `false`, `true` (for this visit), `'always'`. With `'always'`, the button still shows on pages where nothing else opens the panel |
| `boldText`, `shortLines`, `highlightLinks`, `highlightHeadings`, `pauseAnimation`, `focusMode`, `textMagnifier`, `bigTargets`, `focusOutline`, `readAloud`, `voiceCommands`, `captionsBelow`, `muteSound`, `soundAlerts` | boolean                                                                                                                           |
| `side`                                                                                                                                                                                                                   | `left`, `right`, or `null` (where the site put the button)                                                                        |
| `profile`                                                                                                                                                                                                                | profile id or `null`                                                                                                              |
| `lang`                                                                                                                                                                                                                   | code or `null`                                                                                                                    |

New keys are additive (missing keys load as defaults), so the schema stays `v: 1`. Changing an existing key needs a new schema version and a migration in `packages/core/src/migrations.ts`.

## Hooks for your own CSS and links

The head loader and the widget mirror every setting that is not at its default onto `<html>` before first paint, so your own styles can react without a flash:

```css
/* data-a11y-<setting-in-kebab-case>="<value>" */
html[data-a11y-contrast='dark'] .hero {
  background-image: none;
}
html[data-a11y-pause-animation='true'] .carousel {
  animation: none;
}
html[data-a11y-colour-filter] .map-legend {
  outline: 2px solid;
}

/* Public CSS variables */
.chart-label {
  font-size: calc(14px * var(--a11y-text-scale));
} /* 1 to 2 */
```

```js
// --a11y-reduced-motion is 1 when the visitor paused animation, else 0
const calm =
  getComputedStyle(document.documentElement).getPropertyValue('--a11y-reduced-motion').trim() ===
  '1';
```

Any element with `data-a11yw-open`, or a link to `#a11yw-open`, opens the panel. Put one in your footer, for example "Accessibility options", so visitors can always reach it, even after they hide the floating button for a visit. To open the panel on one tab, name it: `data-a11yw-open="audio"` next to a video, for example. The tabs are `main`, `text`, `colour`, `reading`, `audio` and `navigation`.

## Framework wrappers

The packages are in this repository and not on npm yet.

```tsx
// React / Next.js (client component)
import { A11yWidget, useA11ySettings } from '@a11yw/react';
<A11yWidget config={{ preset: 'commercial' }} />;
const settings = useA11ySettings(); // re-renders on change
```

```ts
// Vue / Nuxt (client plugin)
app.use(A11yWidgetPlugin, { preset: 'commercial' });
const settings = useA11ySettings(); // readonly ref
```

```ts
// Angular (standalone)
bootstrapApplication(App, { providers: [provideA11yWidget({ preset: 'gov' })] });
inject(A11yWidgetService).settings(); // signal
```

## Analytics payload (opt-in only)

The widget POSTs `text/plain` JSON to your endpoint: `{"v":1,"events":[{"f":"textSize","v":"150"}]}`. It contains no IDs, URLs, timestamps or cookies, and holds at most 50 events per batch.
