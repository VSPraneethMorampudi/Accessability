# Release checklist

Nothing is released until every box below is ticked, and the person ticking it has written their name and the date in the release notes. Automated checks catch a lot, but they can't tell you whether a blind person can actually use the panel. The manual passes are not optional.

## 1. Automated gates

Run from the repository root. All must pass with no skipped tests.

- [ ] `pnpm lint`: no errors
- [ ] `pnpm typecheck`
- [ ] `pnpm test`: unit tests, including `undo.test.ts` (every feature undoes exactly)
- [ ] `pnpm format:check`
- [ ] `pnpm build`: also regenerates the SRI hashes in `dist/snippet.html` and the folder `accessibility-widget/`, which must be committed
- [ ] `pnpm size`: within the budgets in `.size-limit.json`. If a budget was raised, the reason is in the release notes
- [ ] `pnpm test:e2e`: browser tests in Chromium, Firefox, WebKit and on a phone profile, including the axe scan of the panel

`pnpm ci` runs lint, types, unit tests, build and size in one go.

## 2. Manual assistive technology passes

Run `pnpm serve` and do each pass on the demo (`/`), on `/e2e/gov.html`, which uses the government preset, and on `/e2e/old.htm`, which has no `<main>` and old markup. Record the browser and AT versions.

| Screen reader | Browser            | Device           |
| ------------- | ------------------ | ---------------- |
| NVDA (latest) | Chrome and Firefox | Windows          |
| JAWS (latest) | Chrome             | Windows          |
| VoiceOver     | Safari             | macOS and iPhone |
| TalkBack      | Chrome             | Android          |

For each one, check:

- [ ] The button is announced as "Accessibility options, button", and with "2 settings on" added when something is on
- [ ] Opening the panel announces a dialog and lands on its heading; Escape closes it and returns to the button
- [ ] Every control announces its name, role and state (pressed / not pressed, checked radio, selected tab)
- [ ] Changing a setting is announced once, politely, without interrupting
- [ ] The set "Screen reader user" turns on only muting and stop moving content, and its note is read
- [ ] Nothing ever speaks over the screen reader: read aloud only starts from a button press
- [ ] Reader view and Page structure open, can be used, and return focus to where they were opened from
- [ ] Error messages (for example "No Hindi voice is installed") are announced and shown
- [ ] The page's own content reads exactly the same with the widget on as with it off (the widget changes no semantics)

## 3. Keyboard and visual passes

- [ ] Everything works with keyboard only, in a logical order, with a visible focus ring
- [ ] Alt+Shift+A opens and closes the panel
- [ ] The panel at 200% browser zoom and at 320 px wide has no sideways scrolling
- [ ] Windows High Contrast (forced colours): the panel is usable and the widget's colour filters switch themselves off
- [ ] Every setting at its strongest level, on the demo and on `/e2e/old.htm`: nothing overlaps, disappears or becomes unreadable
- [ ] Read aloud with real voices (not the test stubs) on Windows, Android and iPhone, in English and Hindi

- [ ] The copied folder: put `accessibility-widget/` and the one line into a website that isn't ours, and follow its README word for word

## 4. Language

- [ ] A Hindi speaker has read every new or changed Hindi string in the panel, in context

## 5. People

- [ ] For any new feature, or any change to how an existing one behaves: tested with at least one person from the group it's for (see the [research plan](../features/evaluation.md#plan-for-testing-with-people))
- [ ] New user-facing text checked against the [claims policy](../compliance/claims-policy.md)

## 6. Ship

- [ ] `CHANGELOG.md` updated, including any raised size budget and any known gaps
- [ ] Version bumped in `packages/widget/package.json`
- [ ] Tag created and the built files published with their SRI hashes
