# Accessibility button for any website

A button in the corner of a website. It opens a panel where visitors choose their own text size, colours, reading help and sound settings, in English or Hindi.

Adding it means copying one folder and pasting one line. There is nothing to install or build.

## Put it on your website

1. Copy the folder [accessibility-widget](accessibility-widget) into the main folder of your website. That is the folder with the home page in it.
2. Paste this line just before `</head>`:

   ```html
   <script src="/accessibility-widget/accessibility.js"></script>
   ```

3. Open your website. The button is in the bottom right corner.

The folder has its own [guide](accessibility-widget/README.md). It says where the line goes in WordPress, PHP, ASP.NET and others, how to change the colour or the corner, and what to check if the button doesn't appear.

## See it first

Double-click [demo/index.html](demo/index.html). It is one website, Monsoon Watch, with text, a map, a table, a form, sirens and a film, so every setting has something to change. It works without a server and without internet. The folder to copy brings its own documentation along: [how-it-works.html](accessibility-widget/how-it-works.html), a page for people who don't read code, with the architecture, the reason for every feature and the research behind it. "How this works, and why" in the panel opens it.

> **What it is:** a way for each visitor to adjust an accessible site to suit them.
> **What it is not:** a compliance fix. It cannot add alt text, fix forms, repair keyboard traps, caption video or fix PDFs. Never describe it as making a site WCAG, GIGW or ADA compliant. See [docs/compliance/claims-policy.md](docs/compliance/claims-policy.md).

## What visitors get

| Tab      | What is on it                                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Main     | Text size, page colours, read this page, reader view, stop moving content, and eight ready-made sets, for example for low vision or dyslexia |
| Text     | Text size, easier-to-read font, space between lines, letters and words, shorter lines, larger text under the pointer                         |
| Colour   | Dark, light, peach and inverted page colours, colour strength, colour-blind filter, underlined links, boxed headings                         |
| Reading  | Reader view, reading guide, dimming everything else, stop moving content, hide images                                                        |
| Sound    | Read aloud with a player, speaking speed, click to hear, larger captions, mute, alerts when sound plays                                      |
| Controls | List of headings, regions and links, bigger buttons, bigger pointer, clearer keyboard focus                                                  |

That is 24 settings in all. Every change shows on the page at once and can be undone one step at a time or all together. The panel opens with the button, with Alt+Shift+A, or with any link or button on the page that has `data-a11yw-open`.

[What other tools offer and what we added, left out or plan next](docs/features/gap-analysis.md) explains the choice.

## For developers

One TypeScript core with no runtime dependencies, drawn in a Shadow DOM so the website's styles and the panel's can't disturb each other.

```bash
pnpm install
pnpm build          # writes accessibility-widget/ and packages/widget/dist
pnpm serve          # the demo at http://localhost:8080, with a strict Content-Security-Policy
pnpm test           # unit tests, including "remove() undoes apply()" for every setting
pnpm test:e2e       # browser tests with axe (run `npx playwright install` once)
pnpm ci             # lint, types, tests, build, size budgets
```

`accessibility-widget/` is built, so don't edit `a11yw.js` or `accessibility.js` in it. Change the code in `packages/` and run `pnpm build`. CI fails if the folder is out of date.

Sites that pin every file with an integrity hash can use two tags instead of one, and there are wrappers for React, Vue, Angular, WordPress, Drupal and Shopify. Both are described in [configuration and runtime API](docs/api/configuration.md).

### What's in the repo

| Path                                                                                             | What it is                                                                                                              |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| [accessibility-widget](accessibility-widget)                                                     | The finished folder to copy into a website                                                                              |
| [demo](demo)                                                                                     | The demo website                                                                                                        |
| [packages/core](packages/core)                                                                   | State, config and presets, storage and migrations, i18n, page stylesheet, module engine                                 |
| [packages/features](packages/features)                                                           | One module per setting; read aloud, page structure, voice commands                                                      |
| [packages/ui](packages/ui)                                                                       | Button, panel, reader view, page structure and player in a Shadow DOM, plus design tokens and icons                     |
| [packages/loader](packages/loader)                                                               | `accessibility.js`, the one line, and the head loader for sites that use two tags                                       |
| [packages/locales](packages/locales)                                                             | `en.json`, `hi.json`                                                                                                    |
| [packages/widget](packages/widget)                                                               | Assembles everything: `init()`, script-tag bundle, npm ESM build, bundled types                                         |
| [packages/react](packages/react), [vue](packages/vue), [angular](packages/angular)               | Framework wrappers (no logic)                                                                                           |
| [packages/wordpress](packages/wordpress), [drupal](packages/drupal), [shopify](packages/shopify) | CMS plugin, module and app embed                                                                                        |
| [packages/tts-proxy](packages/tts-proxy)                                                         | Optional backend: cloud voices and anonymous counts (Node or Cloudflare Worker)                                         |
| [e2e](e2e)                                                                                       | Playwright: keyboard, focus, persistence, reflow, target size, CSP, the copied folder, axe in every language and colour |
| [docs](docs)                                                                                     | Everything each team owns, listed below                                                                                 |

### Documents by team

| Team                 | Documents                                                                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Everyone             | [Feature guide](docs/features/README.md): every feature, how it works (flow charts and architecture diagrams), the UX and psychological reasoning, the evidence, and the user research plan                                                      |
| UI/UX                | [Panel design](docs/features/panel.md), [ready-made sets](docs/features/profiles.md), [comparison with other tools](docs/features/gap-analysis.md), [research and usability test plan](docs/features/evaluation.md#plan-for-testing-with-people) |
| Software development | [Architecture](docs/architecture/overview.md), [feature architecture](docs/features/architecture.md), [decisions (ADRs)](docs/architecture/decisions.md), [configuration and runtime API](docs/api/configuration.md)                             |
| API and backend      | [TTS proxy README](packages/tts-proxy/README.md), [OpenAPI contract](packages/tts-proxy/openapi.yaml)                                                                                                                                            |
| QA                   | [What's tested and what isn't](docs/features/evaluation.md#what-we-have-verified), [manual assistive-tech checks](docs/qa/release-checklist.md#2-manual-assistive-technology-passes), [release checklist](docs/qa/release-checklist.md)          |
| Security             | [SECURITY.md](SECURITY.md), [what leaves the device](docs/features/architecture.md#what-leaves-the-device)                                                                                                                                       |
| Compliance and sales | [Claims policy](docs/compliance/claims-policy.md) (includes wording for accessibility statements), [WCAG mapping per feature](docs/features/README.md#every-feature-at-a-glance)                                                                 |

**Not written yet:** a threat model, a security audit report, an IS 17802 mapping, an ACR (VPAT) template and a user interview guide.

### Size budgets

Checked in CI by size-limit, gzipped. Why they were raised: [ADR-006](docs/architecture/decisions.md#adr-006-head-loader-carries-the-page-css-deviation) and [ADR-013](docs/architecture/decisions.md#adr-013-a-panel-with-tabs-and-the-settings-people-come-for-first).

| Item                                               | Budget  | Now     |
| -------------------------------------------------- | ------- | ------- |
| `accessibility.js`, the one line (blocks the page) | 5.75 KB | 5.5 KB  |
| Head loader, for sites that use two tags           | 5.5 KB  | 5.3 KB  |
| `a11yw.js`, everything included (doesn't block)    | 58 KB   | 57.3 KB |
| npm entry, lazy modules not counted                | 52 KB   | 51.4 KB |
| Largest lazy module                                | 8 KB    | 5.9 KB  |

## Licence

MIT for the code. The icons are from Phosphor (MIT). The fonts are Atkinson Hyperlegible and OpenDyslexic, under the SIL Open Font License 1.1. Their licences are in `accessibility-widget/LICENSES.txt` and next to the font files.
