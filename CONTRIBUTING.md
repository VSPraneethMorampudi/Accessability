# Contributing

## Setup

Node 20+ and pnpm 10. Run `pnpm install`, then `pnpm ci` before you push.

## Rules that are not negotiable

1. **The widget never changes the host page's semantics.** No injected ARIA, no rewritten alt text, no "auto-fix". It changes presentation only. A test asserts this.
2. **`remove()` undoes `apply()` exactly.** Every feature module is covered by `packages/features/test/undo.test.ts`. A new module must be added to its list.
3. **It never interferes with assistive tech.** It doesn't move focus unasked, doesn't trap keys outside its own dialog, and doesn't speak unless the user pressed something.
4. **No HTML strings.** Build DOM with `h()` from `@a11yw/core`. Lint blocks `innerHTML`, `eval` and similar.
5. **Every string goes in `en.json` and `hi.json`.** Name the effect, not the disability ("Stop moving content", not "Epilepsy mode"), and use plain verbs ("Make text bigger").
6. **No compliance claims** in code, docs or copy. See [docs/compliance/claims-policy.md](docs/compliance/claims-policy.md).

## Adding a control

1. Add the setting, its allowed values and its default in `packages/core/src/defaults.ts`. Add a migration if the saved format changes.
2. If it's CSS-only, add its class function in `classes.ts` and rules in `page-css.ts` (always skip `#a11yw-host`).
3. Write the module in `packages/features/src/modules/`. Lazy-load it in `registry.ts` if it's heavy or pointer-driven.
4. Add it to `CONTROLS` in `meta.ts`, and its strings to every locale.
5. Add it to `undo.test.ts`, then run the e2e axe tests.
6. Add its id to the lists in the WordPress plugin, the Drupal module, the TTS proxy and `docs/api/configuration.md`. `lists.test.ts` tells you which one is missing.
7. Run `pnpm build` and commit `accessibility-widget/` with your change. CI fails if the folder is out of date.
8. Add a changeset: `pnpm changeset`.

## Commits and releases

Releases use Changesets. Patch and minor releases never change the config API or the saved-settings format.
