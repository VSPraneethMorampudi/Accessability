# Architecture decision records

Each record gives the decision, why we made it and what it costs. Records marked **Deviation** differ from the original build plan and need sign-off from the product owner.

---

## ADR-001: Shadow DOM with a native `<dialog>`

**Decision.** The UI lives in `<a11yw-root id="a11yw-host">` with an open shadow root. The panel is a native `<dialog>` opened with `showModal()`.

**Why.** Host CSS can't break the panel, and the panel's CSS can't leak into the host. `showModal()` gives us top layer, inertness of the page behind it, Escape handling and a correct dialog role on every current engine, which is less code than a hand-built modal and fewer AT bugs.

**Cost.** The open shadow root is reachable by page scripts (see audit finding R-5). A closed root would block test tools and AT bookmarklets, so we accept this.

## ADR-002: One generated page stylesheet, adopted, not injected

**Decision.** All page-level effects are classes on `<html>` plus one stylesheet adopted through `adoptedStyleSheets`. On browsers without constructable stylesheets we fall back to a `<style nonce>` element.

**Why.** Inline `style=""` and `<style>` elements are blocked by a strict `style-src`. Government CSPs commonly forbid `'unsafe-inline'`. Classes also make undo trivial.

## ADR-003: Presentation only; no "auto-fix"

**Decision.** The widget never adds ARIA, alt text, labels or roles to the host page, and never claims to fix anything.

**Why.** Overlay "auto-fixes" have a documented history of breaking screen reader experiences and of being cited in lawsuits. The honest value of a widget is user preference, not remediation.

## ADR-004: Zero runtime dependencies

**Why.** It keeps the size budget, means one SRI hash covers everything and gives a minimal supply-chain surface. Fonts come from `@fontsource` at build time only, and their licences are copied alongside.

## ADR-005: Settings stored only on the device

**Decision.** Settings are kept in `localStorage` under `a11yw:v1`, with a memory fallback and a pluggable `StorageAdapter`. There are no cookies, no IDs and no server sync.

**Why.** Privacy by default means no consent banner is needed under the DPDP Act or GDPR for strictly functional local storage of a user's own choice. Native apps can bridge storage through the adapter.

## ADR-006: Head loader carries the page CSS (Deviation)

**Plan.** A loader of 2 KB or less, gzipped.

**Built.** 5.3 KB gzipped, budget 5.5 KB. `accessibility.js`, which also loads the widget, is 5.5 KB, budget 5.75 KB. It was 4.3 KB at first and grew with the stylesheet: colour-blind filters, peach, shorter lines, bigger buttons, bolder text, and pictures behind words.

**Why.** To avoid a flash of unadjusted content (for example a white flash for someone using dark contrast, which is a real harm for photophobic users), the loader must apply the full page stylesheet before first paint. That stylesheet, with every rule for every control, makes up most of the file.

**Options for the product owner:**

| Option                                                           | Loader size             | Flash on load              | Requests |
| ---------------------------------------------------------------- | ----------------------- | -------------------------- | -------- |
| A. Current: CSS inside the loader                                | 5.3 KB                  | None                       | 1        |
| B. Loader applies classes only; CSS arrives with the main bundle | Much smaller            | Yes, until `a11yw.js` runs | 1        |
| C. Loader plus a separate `a11yw-page.css` `<link>`              | About the same in total | None (render-blocking CSS) | 2        |

**Recommendation.** Keep A. It's the only option with no flash and no extra request, and the loader is cached after the first visit. C is a reasonable alternative for sites that already serve many CSS files over HTTP/2.

## ADR-007: Public npm package is `@a11yw/widget` only (Deviation)

**Plan.** Separate `core`, `ui` and `features` packages.

**Built.** Those exist as private workspace packages. Only `@a11yw/widget` (plus the wrappers) is published, with bundled types.

**Why.** Separate packages would force us to version an internal API we want to keep changing. It's one install for users and one semver surface.

## ADR-008: Voice commands off in the gov preset (Deviation)

**Why.** Chrome's `SpeechRecognition` streams microphone audio to Google's servers. That is a third-party data flow the gov preset promises not to make. In the commercial preset it stays opt-in (`features.voiceCommands: true`) and the panel tells the user where their audio goes.

## ADR-009: Cloud TTS only through the site owner's own proxy

**Why.** The widget never holds a TTS vendor key and never calls a vendor directly. The gov preset additionally requires the proxy to be on the same origin, so no new domain appears in the CSP or in a privacy notice.

## ADR-010: Text size `auto` mode, measured on every page

**Why.** Many sites size text in px, which makes `rem` scaling do nothing. Zoom works everywhere but reflows less cleanly. Measuring gives the best of both without asking the site owner.

**Changed.** We used to measure once per site and trust the result. On sites that mix new pages in rem with old ones in px, "Make text bigger" then did nothing on half of the pages. Now every page is measured, and the last result only gives the loader a head start.

**Cost.** On a page of the other kind than the last one, the text can change size once, just after it appears.

## ADR-011: Strings name effects, not conditions

**Why.** "Calm" under "Colour strength" doesn't ask a user to self-identify a disability. Profiles are the one place we name conditions, because we expect people to look for them by name. We keep them short and respectful, and the research plan re-tests this.

## ADR-012: A folder to copy and one line to paste

**Decision.** `accessibility-widget/` holds the built files, the fonts, a guide and the licences, and is committed. A site copies it and adds `<script src="/accessibility-widget/accessibility.js"></script>`.

**Why.** Many of the sites this is for are kept by people without Node, npm or a build. `accessibility.js` finds everything else from its own address, so the folder can sit anywhere. It is plain ASCII, because old sites use old character sets, and adds a version to the address of `a11yw.js`, so a replaced folder never mixes with cached files.

**Cost.** Built files are in the repository. CI fails if they don't match the code. One integrity hash can't cover both files, so sites that need hashes use two tags.

## ADR-013: A panel with tabs, and the settings people come for first

**Decision.** Six tabs instead of five closed sections. The Main tab has five everyday settings, with the ready-made sets below. The page is not dimmed. Yellow marks only what the visitor changed. Undo and Reset all are always in view.

**Why.** The first version showed no setting at all until something was opened, covered the page it was changing, and had no way to take back one step. The reasoning is in [the panel itself](../features/panel.md), and the comparison with other tools in [gap-analysis.md](../features/gap-analysis.md).

**Cost.** The script bundle grew from 43.5 to 52.7 KB (budget 44 to 53 KB) and the npm entry from 37.5 to 47.6 KB (budget 38 to 48 KB): tabs, options drawn with their effect, icons, search words in two languages, undo, the player, the new settings, and telling Indian scripts apart. Neither file blocks the page.

**Later.** 57.3 and 51.4 KB (budgets 58 and 52 KB) with captions below the video, bolder text, the button that explains itself, Bhashini, stopping sliders, and the repairs that came out of measuring every feature.

## ADR-014: Phosphor icons, two-tone

**Decision.** Icons come from Phosphor (MIT) in the duotone weight, copied in as path data, so there is no dependency.

**Why.** We compared Phosphor, Lucide, Tabler, Material Symbols and Fluent, and Microsoft's photo-like 3D icons. The second tone lets an icon show that a setting is on without a second set. The 3D icons weigh 15 to 43 KB each, blur at 24 px, partly vanish on white and can't follow high contrast colours.

## ADR-015: One demo website

**Decision.** `demo/` (Monsoon Watch) replaces the portal, shop, auction and other sites in `apps/`. Pages that only tests need, such as an old site without a doctype, are in `e2e/pages/`.

**Why.** One page that gives every setting something to change is easier to show and to keep correct. It opens by double-click, without a server.

**Cost.** The feedback form and the assistant of the old portal are gone. They are in the git history.

## ADR-016: The widget enlarges itself on pages that phones shrink

**Decision.** On a phone, the widget compares the width of the page with that of the screen and enlarges the button and panel by the same factor.

**Why.** Pages without a viewport tag are shown at 980 px on a phone and shrunk to fit. Without this the button would be under half its size on the sites that need it most.

## ADR-017: Some functions of the browser are watched while a setting is on

**Decision.** While "Mute all sound" or the sound alert is on, `HTMLMediaElement.prototype.play` is replaced by one that tells us first. While "Stop moving content" is on, the same goes for `Element.prototype.animate` and `matchMedia`. Switched off, the browser's own functions are back.

**Why.** Most sounds made by scripts come from an `<audio>` that is never put on the page, and its events reach nobody. Animations made by scripts have no start event at all. Without this, "all sound" and "stop" promise more than they do.

**Cost.** We touch something a page's scripts also use. So the function passes everything on unchanged, a test checks that the original is back afterwards, and nobody who hasn't switched the setting on is affected.

## ADR-018: The page's own language switch, not a second one

**Decision.** The panel follows the choice made in Bhashini and offers "Change page language", which leads to the switch the page already has.

**Why.** Translating is the website's job, and it has the rights and the checks for it. Two language lists on one page would contradict each other sooner or later.

## ADR-019: The documentation travels with the folder

**Decision.** `accessibility-widget/how-it-works.html` explains the architecture, every feature and the research in plain words. The panel links to it. It shows each setting with its icon from the panel, an everyday moment, and a drawn picture of the page before and after. It is written by hand, in English.

**Why.** The files in `docs/` are read by programmers. The people who decide about the widget, or use it, never see them, and a copied folder doesn't contain them.

**Three pages, not one.** On a phone, one page was 49 screens long, and people spend about three quarters of their time in the first two (Nielsen Norman Group, 2018). So: what it does, how it is built, the research. On the first, the kinds of settings stay at the top of the screen with the icons of the panel, and the reasons are folded.

**Limits stand where they matter.** "The small print, in large print" on the first page lists what stays private, what the button can't do, how well it is tested and what it is, like the label on a packet of food. A short "Good to know" stands next to the features concerned, and in the panel under Seizure safe and Read aloud. A new version means a new version number and date there.

**Cost.** The same facts stand in two places. Tests check that the page names every setting of the panel and draws the same icons. A site that doesn't want the link uses `data-about-url="false"`.

## Open items needing owner input

1. ADR-006 option choice.
2. The UX4G accent colour (`#0a4d9b`) is a placeholder. Replace it with the exact token from the UX4G build in use.
3. Azure Neural voice names in `providers.ts` (`hi-IN-SwaraNeural`, `en-IN-NeerjaNeural`) need confirming against the subscription's region.
