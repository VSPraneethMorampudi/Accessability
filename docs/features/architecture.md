# Architecture

This page explains how the widget is built and how any feature gets from a tap in the panel onto the page. The feature pages assume you have read it. For the reasoning behind the big choices, see the [architecture decision records](../architecture/decisions.md).

## The pieces

A site adds one line that loads `accessibility.js`. That small file paints the visitor's saved settings and then loads the widget, `a11yw.js`, from the same folder. Sites that pin each file with an integrity hash can use two tags instead, `a11yw-loader.js` and `a11yw.js`, which do the same two jobs. Inside the repository it is split into packages that each do one job.

```mermaid
flowchart LR
  subgraph Host["Host page (the government or business site)"]
    direction TB
    L["accessibility.js in head<br/>reads saved settings,<br/>paints before first frame"]
    P["Page DOM<br/>(never re-labelled by us)"]
  end

  subgraph Widget["a11yw.js / @a11yw/widget"]
    direction TB
    C["core<br/>config, settings store,<br/>CSS manager, engine, i18n"]
    F["features<br/>one module per setting"]
    U["ui<br/>button + dialog panel<br/>in a shadow root"]
    LO["locales<br/>English, Hindi"]
  end
  L -- "loads, without holding<br/>up the page" --> Widget

  subgraph Optional["Optional, run by the site owner"]
    T["tts-proxy<br/>cloud voices through<br/>the owner's own server"]
  end

  L -- "classes on html +<br/>one stylesheet" --> P
  U -- "user changes a setting" --> C
  C -- "apply / remove" --> F
  F -- "classes, overlays,<br/>media control" --> P
  LO --> U
  F -. "only if the site<br/>configured cloud voices" .-> T
```

| Package     | Job                                                                                        | Talks to the page by                                                 |
| ----------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `core`      | Reads config, validates and stores settings, owns the single page stylesheet, runs modules | Adding classes to `<html>`, adopting one stylesheet                  |
| `features`  | One module per setting, each with `apply()` and `remove()`                                 | Classes, an overlay layer, pausing or muting media                   |
| `loader`    | `accessibility.js` (the one line) and the head loader for sites with two tags              | The same classes and stylesheet, before the first paint              |
| `ui`        | The floating button, the panel dialog, reader view, page structure, the reading player     | A shadow root, so page CSS can't break it and its CSS can't leak out |
| `locales`   | English and Hindi strings                                                                  | Nothing directly                                                     |
| `widget`    | Glues the above together, exposes `init()`                                                 | Nothing directly                                                     |
| `tts-proxy` | Optional server for high-quality cloud voices                                              | Only receives text the user asked to hear                            |

## The rules every feature follows

These rules are why 24 settings can be switched on in any combination without the page falling apart.

1. **A feature is a class on `<html>` wherever possible.** One generated stylesheet holds a rule for every class. Turning a feature off removes the class, and the page is exactly as it was. Most of the Text and Colour features are nothing more than this.
2. **When CSS isn't enough, a module does the work and keeps a record.** Muting media, pausing GIFs, drawing a reading ruler, and turning on captions all need script. Each such module remembers exactly what it touched so `remove()` can put it back, and it touches only what it started (for example, it unmutes only the videos it muted).
3. **No inline styles, no HTML strings.** Government sites often run a strict Content Security Policy that blocks `style=""` and inline `<style>`. We use `adoptedStyleSheets` and set properties through the CSS object model, and build elements with a small `h()` helper instead of `innerHTML`.
4. **Everything we insert is marked.** Any node the widget adds to the page carries `data-a11yw`, so we can always find and remove it, and other features know to skip it.
5. **The page's meaning is never changed.** No ARIA, roles, alt text or labels are added to host content. A test compares every accessibility-relevant attribute before and after each feature.

## What happens on page load

Someone who chose dark page colours yesterday must not get a flash of white page today. For a person with photophobia or migraine, that flash is not a cosmetic glitch, it hurts. So the saved settings are applied before the browser paints anything.

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant L as accessibility.js (blocking, about 5 KB)
  participant S as localStorage "a11yw:v1"
  participant W as a11yw.js (async)
  participant E as Engine

  B->>L: Parse head, run loader
  L->>S: Read saved settings
  S-->>L: e.g. contrast: dark, textSize: 150
  L->>B: Add classes to html, adopt page stylesheet
  Note over B: First paint already shows dark colours at 150%
  L->>W: Load from the same folder
  W->>S: Read and sanitise settings again
  W->>E: Start engine with settings
  E->>E: Run modules that need script (filters, GIF pause, captions)
  W->>B: Mount button in shadow root
```

The loader and the widget share one CSS manager (`window.__a11yw_css__`), so the stylesheet is replaced, not duplicated, when the widget arrives.

## What happens when someone changes a setting

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant UI as Panel (shadow root)
  participant St as Settings store
  participant En as Engine
  participant M as Feature module
  participant Pg as Page

  U->>UI: Chooses "Dark" under Page colours
  UI->>St: set("contrast", "dark")
  St->>St: Validate against allowed values, save to localStorage
  St-->>En: change event (changed: contrast)
  St-->>UI: change event
  En->>M: apply("dark") (or remove() when back to default)
  M->>Pg: html gets class a11yw-contrast-dark
  UI->>U: Status bar updates, polite announcement "Page colours: Dark"
```

Some settings can't sensibly be on together. Dimming the page around the pointer and the reading guide both darken the page, so turning one on turns the other off. That rule lives in one table (`CONFLICTS` in `features/src/meta.ts`), not scattered through the code.

## The life of a feature module

```mermaid
stateDiagram-v2
  [*] --> Idle: widget starts
  Idle --> Loading: first time the setting is turned on
  Loading --> Active: module downloaded (lazy chunks only)
  Idle --> Active: eager module, already in the bundle
  Active --> Active: apply(newLevel) when the level changes
  Active --> Active: onDomChange(added nodes) when the page adds content
  Active --> Idle: remove() puts every change back
  Idle --> [*]: destroy()
```

Pages keep changing after load: single-page apps swap views, news tickers add items, videos get injected. Modules that care (stop moving content, hide images, captions, mute) subscribe to one shared `MutationObserver`. It batches new nodes once per animation frame and only runs while at least one module needs it, so a busy page doesn't pay for every mutation.

## Which code loads when

The npm build splits heavy, pointer-driven or audio features into separate chunks. A site that nobody uses the reading guide on never downloads it.

```mermaid
flowchart TD
  A[Widget starts] --> B{Setting is a<br/>simple CSS class?}
  B -- yes --> C[Eager: already in main bundle<br/>must match what the loader painted]
  B -- no --> D{Used yet in this visit?}
  D -- no --> E[Nothing downloaded]
  D -- yes --> F["Dynamic import<br/>speaker, read-aloud, reader-view, page-structure,<br/>reading-guide, focus-mode, text-magnifier,<br/>captions, sound, voice-commands"]
```

The single-file script-tag build inlines everything, so a site can pin one file with one Subresource Integrity hash. That's why its size budget (58 KB gzipped) is larger than the npm build's (52 KB).

## What leaves the device

This diagram is the one privacy reviewers ask for. By default, nothing does.

```mermaid
flowchart LR
  U[User's choices] --> LS[(localStorage<br/>on this device)]
  RA[Read aloud] --> BV{Voice engine}
  BV -- "browser voices (default)" --> OS[Voices installed on the device]
  BV -- "network voice, only if no<br/>on-device voice exists" --> NV[Browser vendor's voice service]
  BV -- "cloud engine, only if the<br/>site owner set it up" --> PX[Site owner's own TTS proxy<br/>same origin in gov preset]
  VC[Voice commands] -- "Chrome sends audio to Google;<br/>off and locked in gov preset" --> G[Browser speech service]
```

- Settings never leave the device. No cookies, no IDs, no sync.
- In the government preset, read aloud prefers voices that run on the device. A network voice is used only when it is the only voice for a language, so a Hindi page isn't left silent.
- Voice commands are off and can't be turned on in the government preset, because Chrome streams microphone audio to Google.
- Anonymous usage counts exist but are opt-in for site owners and forced off in the government preset.

## How we keep these promises true

| Promise                               | Checked by                                                                                                                       |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `remove()` exactly undoes `apply()`   | `packages/features/test/undo.test.ts` snapshots the DOM for every module and every level                                         |
| Host semantics unchanged              | Same test compares roles, names and ARIA attributes                                                                              |
| The panel itself is accessible        | axe-core run in Playwright (`e2e/axe.spec.ts`), plus keyboard and focus tests                                                    |
| Works in other browsers and on phones | Every browser test runs in Chromium, Firefox, WebKit and on a phone profile                                                      |
| The copied folder is all a site needs | `e2e/drop-in.spec.ts`                                                                                                            |
| Stays small                           | `size-limit` budgets: `accessibility.js` 5.75 KB, head loader 5.5 KB, `a11yw.js` 58 KB, npm entry 52 KB, largest lazy chunk 8 KB |
