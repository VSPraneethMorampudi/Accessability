# Changelog

## 0.1.0 (unreleased)

First build. Not yet released: the release gates in [docs/qa/release-checklist.md](docs/qa/release-checklist.md) (manual NVDA, JAWS, VoiceOver and TalkBack passes, and real-user testing) have not been run.

- 17 controls and 8 profiles, English and Hindi.
- Script tag, npm (ESM and types), React/Next.js, Vue/Nuxt, Angular, WordPress, Drupal and Shopify packages.
- Head loader for flash-free restore of saved settings.
- Optional TTS and events proxy (Node and Cloudflare Worker).
- Automated checks run: 124 unit tests, and 17 Playwright tests on Chromium including axe (WCAG 2.0, 2.1 and 2.2 A/AA tags) in light and dark themes, English and Hindi, under a strict CSP with Trusted Types.
- Manual assistive-tech retests: none yet.

### Redesign

- New panel: six tabs, five everyday settings first, no dimming of the page, Undo (30 steps), search with everyday words, pictures from Phosphor. It follows the visitor's own colours, text size and font. The button has a word next to the picture, on phones too.
- **One line to add it:** copy `accessibility-widget/` and link `accessibility.js`. The two-tag way still works.
- New settings: peach page colours, shorter lines of text, make buttons bigger. New: move the button to the other side, links that open a given tab (`data-a11yw-open="audio"`), a player with Back, Next and Speed, listening in the reader view.
- Reading guide and dimming work on touch screens.
- A ready-made set no longer wipes the visitor's own settings.
- Fixed: text size did nothing on some pages of sites that mix rem and px; the button was tiny on phones on old desktop pages; the built files left short global names on the page; Hindi was garbled on pages with old character sets; Safari downloaded the panel font on every page.
- Fixed: on pages translated where they stand (as the government's Bhashini plugin does), letter spacing pulled Hindi, Tamil and Bengali words apart, and read aloud used an English voice. The widget now knows all Indian scripts by their letters.
- Fixed: read aloud gave Bengali, Odia and Punjabi to a Hindi voice, and the reader view spread Hindi letters, also on pages marked correctly.
- Fixed: the settings lists in the WordPress plugin, the Drupal module and the TTS proxy were incomplete. A test now keeps them complete.
- One demo website, Monsoon Watch (`demo/`), replaces all sites in `apps/`. The demo assistant and its server are removed.
- Size budgets raised, reasons in ADR-006 and ADR-013: head loader 5 to 5.25 KB, script bundle 44 to 53 KB, npm entry 38 to 48 KB. New: `accessibility.js` 5.5 KB.
- Automated checks at that point: 247 unit tests, 82 Playwright tests, each in Chromium, Firefox, WebKit and on a phone profile.

### Every feature measured

- New settings: make text bolder, show captions below the video.
- The button says what it is for at the top of a page, and gets small once people read on. It can be hidden for good where something else opens the panel (`hidden: 'always'`).
- The panel follows the language chosen in Bhashini. "Change page language" leads to the page's own switch (`translate`, `data-translate`).
- "Stop moving content" also stops the sliders of Bootstrap, Swiper, FlexSlider, Slick and Owl, films that start later, and animations scripts start later. A film the visitor starts plays.
- Fixed: "Read selected text" never found the selection. "Mute all sound" and the sound alert missed sounds that scripts play without a player on the page, and silent films were announced as sound. Dark, Light and Peach left words on light gradients and photos. Hindi sentences inside English pages got letter spacing. Buttons that stand in a line like a word stayed small.
- Fixed: after the window changed its size or a phone was turned, the button could stay too big, because the browser still reported the old screen. It measures again now.
- Fixed, voice commands: typing works in fields made with React and in e-mail fields, "… लिखो" is understood, and listening no longer ends by itself after a while.
- Every feature's page now has its UI and UX reasons, and [ux-principles.md](docs/features/ux-principles.md) sums them up.
- Size budgets raised, reasons in ADR-006 and ADR-013: `accessibility.js` 5.5 to 5.75 KB, head loader 5.25 to 5.5 KB, script bundle 53 to 58 KB, npm entry 48 to 52 KB.
- New pages in the folder, starting with `how-it-works.html`: every setting with its icon and a picture of before and after, why it is made that way, the architecture and the research. The panel links to them (`aboutUrl`, `data-about-url`).
- Limits are said where they matter: under Seizure safe, next to Read aloud, and in "The small print, in large print" on the first page.
- Automated checks now: 265 unit tests, 127 Playwright tests, each in Chromium, Firefox, WebKit and on a phone profile.

### Since the first build

- Read aloud: language chosen per run of script (Hindi words go to a Hindi voice), Indian voices preferred on Indian sites, currency, dates and phone numbers said as words, buttons and labels skipped on a whole-page read, and parts with no installed voice skipped with a message.
- Sound alerts now use the widget's message bar: announced, closable, and they stay while hovered or focused (WCAG 2.2.1). The old banner left after 6 seconds.
- Voice commands say where the audio goes before they're turned on, and show their feedback on screen as well as announcing it.
- New `feedbackUrl` option (`data-feedback-url`) adds "Tell us how these options work for you" to the panel.
- Demo portal: feedback form, "Was this page useful?" on every page, and a results page for the design team.
- Feature guide in `docs/features/`, claims policy, release checklist.
- Size budgets raised: script build 42 KB to 44 KB (read-aloud language handling, 43.5 KB now) and npm build 37.5 KB to 38 KB (voice privacy note and feedback link, in English and Hindi, 37.5 KB now).
- Automated checks at that point: 162 unit tests, 39 Playwright tests run on desktop and mobile (78 runs).
