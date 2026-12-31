# Text

Seven settings change how text looks: size, font, boldness, line spacing, letter and word spacing, the length of lines, and a magnifier that shows the text under the pointer at a large size. Reading is what people do most on government and business sites, so these are the settings most people will use.

All seven are on the **Text** tab. Text size is also the first setting on the Main tab. Every option is drawn with its own effect: the sizes at their size, the fonts in the font, the spacings with that spacing. The page behind the panel shows the real result at once, so there is no separate sample text.

---

## Make text bigger

### What the user sees

Five choices: Normal, 125%, 150%, 175% and 200%. The page's text grows, and the layout reflows to fit.

### Who it helps

People with low vision, older adults with presbyopia, anyone reading on a small phone screen or from further away than usual, and people with dyslexia, for whom larger print often reduces crowding between letters.

### How it works

Websites size text in two very different ways. Some use relative units (`rem`, `em`), which grow when the page's root font size grows. Many others use fixed pixels, which ignore the root size completely. A widget that only changes the root font size does nothing on half the web, and the user concludes it's broken.

Some sites even mix the two: new pages in relative units, old ones in pixels. So the widget measures on every page before it chooses:

```mermaid
flowchart TD
  A[User chooses 150%] --> B{Site owner forced<br/>rem or zoom mode?}
  B -- yes --> M[Use that mode]
  B -- no --> C{Mode already measured<br/>on this page?}
  C -- yes --> M
  C -- no --> D[Find a real paragraph<br/>longer than 20 characters]
  D --> E{Found one?}
  E -- no --> P[Use the last result<br/>from this site, else rem]
  P --> M
  E -- yes --> F[Measure its font size,<br/>apply 150% in rem mode,<br/>measure again]
  F --> G{Grew by at least 10%?}
  G -- yes --> R[Use rem mode]
  G -- no --> Z[Use zoom mode]
  R --> S[Remember it as the last result]
  Z --> S
  S --> M
  M --> N["rem: html font-size = base x scale<br/>zoom: CSS zoom on body's children"]
```

- **rem mode** sets `html { font-size: calc(base * scale) }`. Text grows and reflows cleanly, as if the person had changed their browser's default font size.
- **zoom mode** applies CSS `zoom` to the body's children. Everything grows, which works on any site.
- The last result is saved (`a11yw:v1:tsm`). On the next page `accessibility.js` starts with it before the first paint, and the full widget then measures that page. On nearly all pages the guess is right and nothing moves.

The first version measured once per site and trusted that for good. On a site that mixes both kinds, "Make text bigger" then did nothing at all on half of the pages.

A reflow rule comes with every text change: long words are allowed to wrap where they would otherwise overflow, so bigger text never pushes the page sideways (WCAG 1.4.10). Normal text is unaffected.

Code: `packages/features/src/modules/text-size.ts`, rules in `packages/core/src/page-css.ts`.

### Why we built it this way

WCAG 1.4.4 asks that text can be resized to 200% without loss of content. Browsers already offer zoom, but many people don't know the shortcut, and on phones pinch zoom forces sideways scrolling on every line. A control that says "Make text bigger" is discoverable, and reflowing text is far easier to read than panning.

The steps stop at 200% because that's the WCAG benchmark and because beyond it most page layouts break down; people who need more usually use a screen magnifier.

### UX and psychological review

- **Predictability:** each step is a fixed, labelled percentage. People can return to exactly what worked last time.
- **No surprise:** "Normal" is the first option and is labelled in words, so people always know where "back" is.
- **Measure, don't ask:** we could have asked site owners to configure the mode. Most wouldn't, and the users of those sites would pay. Measuring takes a few milliseconds.

### Limits

- Text inside images can't be enlarged. That's the site's job (WCAG 1.4.5).
- In zoom mode, fixed-position elements such as sticky headers also grow, and can take more of a small screen.

### Standards

1.4.4 Resize Text (AA), 1.4.10 Reflow (AA).

---

## Space between lines

### What the user sees

Normal, More (1.5), Much more (1.8), Most (2). Lines of text move further apart.

### Who it helps

People with dyslexia, low vision or attention difficulties who lose their place when jumping from the end of one line to the start of the next, and older readers.

### How it works

```mermaid
flowchart LR
  A[User picks Much more] --> B[html gets a11yw-lh-18]
  B --> C["Every element in body except the widget:<br/>line-height: 1.8 !important"]
```

`!important` is deliberate. A user's preference has to beat the site's CSS, or the control would do nothing on many sites.

### Why we built it this way

WCAG 1.4.12 Text Spacing requires that content keeps working when line height is set to 1.5 times the font size, and 1.4.8 (AAA) recommends at least 1.5 for blocks of text. These values come from readability research summarised by the W3C, and they're the same values the browser extensions people already use for this apply. The top step, 2, is for people who need more than the guideline minimum.

### UX and psychological review

Line-spacing changes are low-risk: nothing moves sideways, and each option is drawn as lines with that much space between them. Words ("More", "Much more") instead of numbers spare people from wondering what "1.8" means.

### Limits

Sites with fixed-height boxes can clip text when lines spread out. WCAG 1.4.12 makes that the site's bug, but the user still sees it. Undo or a lower step fixes it.

### Standards

1.4.12 Text Spacing (AA), 1.4.8 Visual Presentation (AAA).

---

## Space between letters and words

### What the user sees

Normal, More, Much more, Most. Letters and words spread out. At "Most", paragraphs also get extra space after them.

| Step      | Word spacing | Letter spacing | Paragraph spacing         |
| --------- | ------------ | -------------- | ------------------------- |
| More      | 0.08 em      | 0.04 em        | unchanged                 |
| Much more | 0.12 em      | 0.08 em        | unchanged                 |
| Most      | 0.16 em      | 0.12 em        | 2 em after each paragraph |

The top step is exactly WCAG 1.4.12's test values.

### Who it helps

People with dyslexia most of all. Also people with low vision, where crowded letters blur together.

### How it works

```mermaid
flowchart TD
  A[User picks Much more] --> B[html gets a11yw-ts-2]
  B --> C[Word spacing 0.12em on all text]
  B --> D{Is the text in Hindi, Marathi, Bengali,<br/>Tamil, Urdu or another joined script?<br/>The page says so, or its letters show it}
  D -- no --> E[Letter spacing 0.08em]
  D -- yes --> F[No letter spacing:<br/>word spacing only]
```

The stylesheet knows the language from the page's `lang` attributes, with the CSS selector `:lang()`. That isn't enough on a page translated where it stands. The government's Bhashini plugin puts Hindi or Tamil in the place of the English text and leaves the page marked as English. So the widget also looks at the letters, at first and whenever the text changes. If most of them belong to a joined script, letter spacing is left out on the whole page.

Code: `packages/core/src/page-css.ts`, `packages/core/src/script.ts` (which script a letter belongs to) and `packages/features/src/modules/text-spacing.ts`.

### Why we built it this way

Extra letter spacing has some of the best evidence of any dyslexia support: Zorzi and colleagues (PNAS, 2012) found it improved reading speed and accuracy for dyslexic children, likely by reducing "crowding", the interference between neighbouring letters.

**The Indian-script exception matters.** In Devanagari and most other Indian scripts, letters join through the headline (shirorekha) and form conjuncts. Letter spacing breaks those joins: "क्ष" falls apart and the headline gets gaps, making text _harder_ to read. Arabic-script languages like Urdu have the same problem with joined letters. So for those languages we apply only word spacing. This is the kind of detail that generic overlay products, built for English, usually get wrong on Indian sites.

### UX and psychological review

Spacing changes are immediately visible, low-risk and easy to back out of. Combining this with the Clear font gives most of the benefit people look for in "dyslexia fonts", with stronger evidence behind it.

### Limits

Text inside images doesn't change. Very wide spacing can make some site buttons wrap their labels.

A few Hindi words on an English page still get letter spacing if the website hasn't marked them with `lang="hi"`. Marked ones are safe, also inside an English sentence. (Until December 2026 they weren't: letter spacing is inherited, so a Hindi paragraph took it over from the English page around it.)

### Standards

1.4.12 Text Spacing (AA).

---

## Make text bolder

### What the user sees

A switch. With it on, all letters get a little thicker and darker, in every script. Nothing on the page moves: every line breaks where it did before.

### Who it helps

People with low vision or low contrast sensitivity, for whom thin grey letters fade into the page. Also anyone on a cheap screen or in bright light.

### How it works

Every letter gets a thin outline in its own colour (`-webkit-text-stroke`, which all current browsers know): 4% of the letter size, and never more than a bit over half a pixel at the normal size, so headings don't clog. Code: the rule with `a11yw-bold` in `packages/core/src/page-css.ts`. The panel and the reader view do the same with their own text.

### Why we built it this way

iPhones and Android phones both have such a setting, so people know it and miss it on websites. We found no figures on how many use it.

**Why an outline and not a bold font.** We tried both, side by side on one page. A bold font is wider, so lines broke in other places and a menu wrapped onto a second row. Headings that were already extra heavy got _thinner_, because the setting asks for one weight for everything. And most sites don't load a bold font for Hindi. The outline has none of these problems.

### UX and psychological review

- **A stable page.** People find their place by where words stand. A setting that moves every line makes them search again.
- **Figure and ground.** Darker letters stand out more from the page. The page's colours stay as they are, so this suits people for whom Page colours would be too much.
- **The label says what happens:** "Make text bolder". It doesn't promise that reading gets easier, because that differs from person to person.

### Limits

- Very small bold text can look a bit filled in. Making text bigger helps more there.
- It adds contrast in effect, not in numbers: grey text stays grey. Page colours changes the colour itself.
- Text inside images doesn't change.

### Standards

A low vision support beyond WCAG.

---

## Shorter lines of text

### What the user sees

A switch. With it on, text on wide pages runs in a column of about 65 characters and lines up at the left edge (at the right edge in languages written from right to left).

### Who it helps

People with dyslexia, low vision or attention difficulties, and anyone reading an old page that fills a wide screen from edge to edge. On phones lines are short already, so little changes there.

### How it works

`p`, `li`, `dd`, `blockquote` and `figcaption` get `max-width: 65ch` and `text-align: start`. Headings, tables, menus and pictures keep their width, so the page keeps its layout.

### Why we built it this way

Going from the end of a long line back to the start of the next one is where people lose their place. WCAG 1.4.8 (AAA) asks that people can have lines of no more than 80 characters that are not justified. Justified text leaves gaps of different widths between the words, and many Indian government pages use it.

It was missing here, while the reading mode in Edge has a column width.

### UX and psychological review

- **Less to do for eye and memory.** A short way back to the start of the next line means fewer lines read twice or skipped.
- **A steady left edge.** Every line starts in the same place, so the eye can find it without looking.
- **Headings, tables and menus stay,** so the page still looks like the page people know.

### Limits

Text that a site puts straight into a `div` instead of a paragraph keeps its width. We can't tell such a `div` from a part of the layout.

### Standards

1.4.8 Visual Presentation (AAA).

---

## Easier-to-read font

### What the user sees

Normal, Clear, OpenDyslexic. Each option is shown in its own font so people can compare.

### Who it helps

People with low vision, dyslexia, and people who find a site's decorative or condensed font hard to read.

### How it works

```mermaid
flowchart TD
  A[User picks Clear] --> B[html gets a11yw-font-readable]
  B --> C{Element is an icon, code,<br/>or aria-hidden?}
  C -- yes --> D[Leave its font alone]
  C -- no --> E["font-family: Atkinson Hyperlegible,<br/>then Verdana, Noto Sans Devanagari, Nirmala UI"]
```

- **Fonts are self-hosted** with the widget, loaded from the site's own server. No request goes to Google Fonts or any other third party, which matters for privacy and for government CSP rules.
- **Icons are excluded.** Many sites draw icons with icon fonts. Changing their font turns a magnifying glass into a random letter, so anything that looks like an icon font, plus `code` and `pre`, keeps its font.
- **Hindi falls back to proper Devanagari fonts** (Noto Sans Devanagari, Nirmala UI), because Atkinson and OpenDyslexic cover Latin script only.

### Why we built it this way

**Clear (Atkinson Hyperlegible)** was designed by the Braille Institute for low-vision readers. It makes easily confused characters distinct: capital I, lowercase l and the number 1; 0 and O; b, d, p and q. Among commonly available fonts it is one of the few designed specifically for legibility rather than looks.

**OpenDyslexic** is offered but not recommended by default. Controlled studies (Rello and Baeza-Yates, ASSETS 2013; Wery and Diliberto, Annals of Dyslexia, 2017) found no improvement in reading speed or accuracy over standard fonts, and an analysis of 15 studies with 688 readers (Azzarello and colleagues, Annals of Dyslexia, 2026) says the same about all such fonts. Some people like it, and preference affects how long people keep reading, so it stays as an option. The Dyslexia set uses Clear plus spacing instead.

### UX and psychological review

Showing each font as a sample respects that font preference is personal and visual. Labelling the option "OpenDyslexic" (a name people search for) rather than "Dyslexia font" avoids promising a benefit the research doesn't support.

### Limits

Text in images and in some canvas-drawn interfaces keeps its font. Pages without `lang` attributes on Hindi text still render correctly, because the fallback list includes Devanagari fonts.

### Standards

Supports 1.4.8 Visual Presentation (AAA) and 1.4.12.

---

## Show text larger when I point to it

### What the user sees

With it on, pointing at a paragraph, heading, list item or table cell (or tapping it, or moving keyboard focus to one) shows its text in a large tooltip near the pointer: 28 px, bold, white on near-black. Escape hides it.

### Who it helps

People with low vision who can read most text but struggle with small print: footnotes, table cells, form hints. It gives a closer look without enlarging the whole page.

### How it works

```mermaid
flowchart TD
  A[Pointer moves, a tap,<br/>or focus moves] --> B[Throttle to one update per frame]
  B --> C[Find the readable block under the point]
  C --> D{Has text, and not<br/>dismissed with Escape?}
  D -- no --> E[Hide tooltip]
  D -- yes --> F[Show up to 280 characters<br/>below the point, or above it<br/>if there's no room]
  G[Escape pressed] --> H[Hide, and stay hidden until<br/>the pointer reaches a different block]
```

The tooltip lives in the widget's own overlay layer, never takes pointer events (so it can't block a click), and is hidden from screen readers with `aria-hidden`: a screen reader already reads the text, and reading it twice would be noise.

Code: `packages/features/src/modules/text-magnifier.ts`, pointer tracking in `packages/features/src/pointer.ts`.

### Why we built it this way

WCAG 1.4.13 sets three rules for content that appears on hover or focus: it must be dismissible without moving the pointer, hoverable, and persistent. The tooltip is dismissed with Escape and stays dismissed until the person moves to something new, so it never fights them. Keyboard users get the same aid as mouse users, because the tooltip also follows focus.

### UX and psychological review

Magnifiers that follow the pointer can be tiring if they flicker. The tooltip updates once per animation frame, only changes when the block under the pointer changes, and is capped in length so it never covers half the screen.

### Limits

It shows text, not images. Very long blocks are cut at 280 characters with an ellipsis.

### Standards

1.4.13 Content on Hover or Focus (AA), supports 1.4.4.
