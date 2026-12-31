# Architecture overview

Audience: developers working on the widget or integrating it deeply.

For what each feature does and why, with diagrams, see the [feature guide](../features/README.md).

## Layers

```
 host page
 ├─ <head> accessibility.js       (blocking, ~5 KB) reads saved settings, adds classes + page CSS before paint,
 │                                then loads a11yw.js from its own folder. With two tags: a11yw-loader.js + a11yw.js
 └─ a11yw.js / @a11yw/widget       init(config)
      ├─ core      config → ResolvedConfig, SettingsStore, I18n, CssManager, Engine, HostContext
      ├─ features  one FeatureModule per setting (apply / remove / onDomChange), lazy where heavy
      ├─ ui        <a11yw-root> + open shadow root: trigger, <dialog> panel, player, reader view, page structure
      └─ locales   en, hi (static JSON, bundled)
 optional backend
 └─ tts-proxy      POST /v1/tts, GET /v1/voices, POST /v1/events, GET /v1/stats  (Node or Worker)
```

Wrappers (React, Vue, Angular, WordPress, Drupal, Shopify) only call `init()` and expose the instance. They contain no feature logic.

## Data flow

1. **Config.** `resolveConfig(user, env)` merges the preset, validates every field (URLs must be http(s) or mailto, selectors are checked with `querySelector`, the accent colour is contrast-checked and numbers are clamped), and enforces the gov rules: analytics off, voice commands off, and a same-origin TTS proxy only. Unknown keys produce a console warning and are ignored, never thrown.
2. **Settings.** `SettingsStore` holds a single `Settings` object (`types.ts`). Every read from storage goes through `migrate` and then `sanitize`, so invalid values fall back to their defaults. Writes are removed from storage when everything is back at default, so a user who never changes anything leaves no trace. A `storage` event keeps tabs in sync.
3. **Page effects.** Most controls are a class on `<html>` (`classes.ts`) that matches a rule in one generated stylesheet (`page-css.ts`). The `CssManager` adopts that sheet with `adoptedStyleSheets`, which avoids inline styles and works under `style-src 'self'`. The loader and the widget share the same manager through `window.__a11yw_css__`, so the head loader's sheet is replaced rather than duplicated.
4. **Engine.** For each changed key, `Engine` calls the module's `apply(value)` or `remove()`. Modules that need DOM, such as pause animation, hide images, read aloud and page structure, get `onDomChange` from one shared throttled `MutationObserver`. `CONFLICTS` handles the one pair that can't be on together (focus mode and reading guide).
5. **UI.** The panel renders from the static `CONTROLS` metadata, so it never downloads a feature module just to draw a control. Changes go `store.set` → `change` event → engine and UI both update.

## Key rules

| Rule                                   | Where it's enforced                                                                                                                     |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `remove()` exactly undoes `apply()`    | `packages/features/test/undo.test.ts` snapshots the DOM and attributes before and after, for every module and level                     |
| The widget never alters host semantics | Same test compares the accessibility-relevant attributes of the host DOM                                                                |
| Nothing styles `#a11yw-host`           | Every page rule is scoped with `:not(#a11yw-host)`, and the e2e axe run covers the panel itself                                         |
| No HTML strings                        | `h()` builder plus ESLint `no-restricted-properties`                                                                                    |
| Text size never breaks px-based sites  | `text-size.ts` calibrates whether `rem` scaling actually grows the text; if not, it falls back to CSS `zoom`. It measures on every page |

## Text size modes

- `rem`: sets the root font size. Clean reflow, but only works on sites sized in rem or em.
- `zoom`: CSS `zoom` on the children of `body`, which works anywhere.
- `auto` (default): measures a probe paragraph after a rem change. If it didn't grow, it uses zoom. It measures on every page, because many sites mix pages in rem with older ones in px. The last result is stored (`a11yw:v1:tsm`) only as a head start for the next page.

## Read aloud

`speaker.ts` (lazy chunk, 5.9 KB gzipped) walks visible text in reading order (`text-map.ts`), splits it into sentences with `Intl.Segmenter` (with a danda-aware regex fallback for Hindi), highlights the current sentence with the CSS Custom Highlight API where supported, and speaks through:

- `BrowserTts`: `speechSynthesis`, with no network. It checks that a voice exists for the language and tells the user if not.
- `CloudTts`: posts one sentence at a time to the site owner's own proxy and plays the MP3 through a `blob:` URL.

## Lazy chunks (npm build)

`speaker`, `read-aloud`, `reader-view`, `page-structure`, `reading-guide`, `focus-mode`, `text-magnifier`, `captions`, `sound` and `voice-commands` load on first use. The script-tag build inlines everything (one file, one SRI hash), which is why its budget is larger.

## Backend (optional)

`packages/tts-proxy` is a single Web-standard `fetch` handler (`handler.ts`) wrapped by `node.ts` (http server, Docker) and `worker.ts` (Cloudflare). Its usage and security notes are in the [proxy README](../../packages/tts-proxy/README.md) (a full threat model is not written yet), and the contract is in [openapi.yaml](../../packages/tts-proxy/openapi.yaml).
