## What changed and why

## Checklist

- [ ] `pnpm ci` passes locally (lint, types, unit tests, build, size budgets)
- [ ] New or changed feature modules: `remove()` fully undoes `apply()` (covered by `undo.test.ts`)
- [ ] No new ARIA, alt text, or focus changes on the **host page**
- [ ] No `innerHTML` / `eval` / inline styles in markup / third-party requests
- [ ] Every new string is in `en.json` **and** `hi.json`
- [ ] Panel changes: keyboard-only check done; axe e2e passes
- [ ] Panel changes: checked with at least one screen reader (name it): ____
- [ ] No marketing or docs copy says "compliant", "certified", "one-line fix" or similar
