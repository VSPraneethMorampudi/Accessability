# Reading

The **Reading** tab is about attention: keeping your place, cutting out distraction, and stopping things that move. It has one action (reader view) and four settings. Reader view and "Stop moving content" are also on the Main tab.

People open this tab with very different needs. A person with ADHD wants fewer things competing for attention. A person with a vestibular disorder needs motion to stop because it makes them dizzy. A person with dyslexia wants to stop losing their line. A person who is simply tired wants a calm page. Each control below serves one of those needs, and the evidence behind them varies a lot, which we've tried to state plainly.

---

## Reader view

### What the user sees

"Reader view" opens a full-screen view with only the page's main text: no menus, sidebars, adverts or pop-ups. It starts with the text size, font, spacing and colours the visitor already chose. A bar at the top shows an estimated reading time and has a Listen button, buttons for smaller and larger text (16 to 48 px, starting at 20 px times the chosen text size) and a choice of Light, Peach or Dark. Escape or Close returns to the page, with focus back on the button that opened it.

### Who it helps

Almost everyone who struggles with busy pages: people with ADHD, dyslexia, low vision, cognitive disabilities and anxiety; screen reader users who want to skip menus (the note of the Screen reader set points here); and anyone reading a long notice on a cluttered government site.

### How it works

```mermaid
flowchart TD
  A[Reader view] --> B{Page has main?}
  B -- yes --> C[Use main]
  B -- no --> D{Page has article?}
  D -- yes --> E[Use the largest article]
  D -- no --> F[Use body]
  C --> G
  E --> G
  F --> G[Walk the content]
  G --> H{Navigation, form, media,<br/>hidden or decorative?}
  H -- yes --> I[Skip it]
  H -- no --> J{Tag on the allowlist?<br/>headings, p, lists, tables,<br/>links, images, quotes...}
  J -- yes --> K[Create a fresh element of that tag,<br/>copy only safe attributes]
  J -- no --> L[Create a plain div for its content]
  K --> M[Drop empty wrappers]
  L --> M
  M --> N["Show in the full-screen view<br/>reading time = words / 200 per minute"]
```

Nothing is cloned. Every element is created fresh from an allowlist, with only safe attributes (links are checked to be http, https, mailto or tel). No script, inline event handler or style from the page can come along, so a compromised or messy page can't affect the reader.

The copy is marked with the language its letters show, even where the page names another one, for example after a translation. So Listen and screen readers pick the right voice, and joined letters stay together.

Code: `packages/features/src/modules/reader-view.ts` (extraction), `packages/ui/src/reader.ts` (the view).

### Why we built it this way

Reader modes are now standard in Safari, Firefox and Edge (Immersive Reader). People who use them recognise the idea. On government sites in particular, the useful content is often a small part of the page, surrounded by navigation, banners, logos and notices.

Cognitive load theory (Sweller, 1988) explains the benefit: working memory is limited, and every element on screen that isn't the task uses some of it. Removing them leaves more for understanding. The three colours respect different needs: Peach for people who find pure white glaring (the evidence is under [Page colours](colour.md#page-colours)), and Dark for those with photophobia. They have the same names as in the panel, so there is one thing to learn, not two.

**Listening and reading in one place.** The reading modes of Edge and Chrome read the text aloud while showing it clean. Ours kept the two apart: people had to choose between a calm page and the voice. Now the Listen button reads the clean text, with the same player as on the page.

### UX and psychological review

- It's an action, not a setting: it doesn't change the page, so there's nothing to undo and nothing to remember to turn off.
- The first version ignored what the visitor had set. Somebody who read at 200% in dark colours got 20 px black on white, and had to set it all again.
- Showing reading time sets expectations, which helps people with anxiety or limited energy decide whether to read now.
- Focus moves to the reader's heading when it opens and back to the opener when it closes, so keyboard and screen reader users never lose their place.

### Limits

- Forms are left out on purpose, because a copied form wouldn't submit. People return to the page to fill them in.
- On pages that don't use `main` or `article`, extraction falls back to the body and may include some leftovers.

### Standards

Supports 1.3.2 Meaningful Sequence, 1.4.8 Visual Presentation (AAA) and 2.4.1 Bypass Blocks.

---

## Reading guide

### What the user sees

Off, Line, Window.

- **Line:** a ruler that sits on the line of text under the pointer, sized to fit that line exactly: a thin blue line above, a thicker one below, and no fill over the words.
- **Window:** the page dims (60% black) except for a clear band about 88 px tall around the pointer.

Both follow the pointer, and also follow keyboard focus. On a touch screen they wait a little above the middle of the screen while the text scrolls through them, and a tap moves them to another height.

### Who it helps

People who lose their place between lines: many with dyslexia, ADHD or low vision, and people reading long, dense notices. Line is part of the Dyslexia set.

### How it works

```mermaid
flowchart TD
  A[Pointer or focus moves] --> B[Throttle to one update per frame]
  T["Touch screen: no pointer.<br/>Wait at 40% of the height,<br/>or where the last tap was"] --> B
  B --> C{Mode}
  C -- Line --> D["Ask the browser for the text line<br/>at this point (caretPositionFromPoint)"]
  D --> E{Over text?}
  E -- yes --> F[Fit the ruler to that line's<br/>exact top and height]
  E -- no, or on a touch screen --> G[Ruler of a fixed height,<br/>larger with larger text]
  C -- Window --> H[Shade above: from top to pointer − 44px<br/>Shade below: from pointer + 44px to bottom]
```

Everything is drawn in the widget's overlay. The page's DOM isn't touched, and pointer events pass straight through.

Code: `packages/features/src/modules/reading-guide.ts`.

### Why we built it this way

Physical reading rulers and "typoscopes" (a card with a slot) have long been used by teachers and low-vision services, and many readers say they help. The best study of rulers on a screen (Niklaus and colleagues, CHI 2023) tested four designs with 91 readers with dyslexia and 86 without. Three of them made people read 10 to 20 words per minute faster on average, and readers with dyslexia gained the most. There was no single favourite, which is why we offer two. **The evidence is still modest:** it is one online study, and faster isn't the same as understanding more.

So we made it as harmless as possible:

- **The ruler never covers the words.** An earlier version put a tinted bar over the line, which lowered the contrast of exactly the text being read. Now it's two lines, above and below, with a white halo so it shows on dark pages too.
- **It snaps to the actual line.** A fixed-height bar is wrong for both a 60 px headline and 14 px small print.
- **We don't offer coloured overlays** (tinted screens marketed for "visual stress"). The American Academy of Pediatrics and ophthalmology bodies have stated that coloured overlays and lenses are not supported by evidence as a treatment for dyslexia, and we don't want to imply otherwise.

### UX and psychological review

Line and Window are labelled by what they look like, not by how they work. The guide and "Dim everything except what I point to" both darken the page, and on together they'd be confusing, so turning one on turns the other off.

### Limits

On touch screens the ruler doesn't snap to a line, because it would hop from line to line while the text scrolls. It can't help with text inside images.

### Standards

Supports 1.4.8 Visual Presentation (AAA); a cognitive support beyond WCAG.

---

## Dim everything except what I point to

### What the user sees

The whole page dims to 60% black except the block (paragraph, list item, card) under the pointer or keyboard focus, which stays fully bright. On a touch screen the bright block is the one a little above the middle of the screen, or the one last tapped.

### Who it helps

People with ADHD or other attention difficulties, people who are easily overwhelmed, and anyone working through a long form or list one item at a time. Part of the ADHD and focus set.

### How it works

```mermaid
flowchart LR
  A[Pointer or focus moves,<br/>or the page scrolls on a phone] --> B[Find the readable block<br/>under the point]
  B --> C[Move one overlay box<br/>to that block's rectangle]
  C --> D["Box has a huge shadow:<br/>0 0 0 200vmax rgba(0,0,0,0.6)"]
  D --> E[Everything outside the box is dimmed]
```

One overlay element with a giant box shadow creates the "hole". Nothing on the page is restyled, and pointer events pass through, so links and buttons work normally.

Code: `packages/features/src/modules/focus-mode.ts`.

### Why we built it this way

Visual clutter competes for attention, and for people with ADHD the competition is harder to win. Reducing what's visible reduces the load on working memory (Sweller, 1988). Highlighting the current block rather than a fixed band means the bright area always matches a meaningful unit of content.

### UX and psychological review

The label says what will happen in ordinary words. Because the dimming follows the person, it never hides what they're trying to reach. It can't be on together with the reading guide.

### Limits

On pages with very large blocks (a whole column as one element), the bright area can be big. The block finder skips oversized wrappers to reduce this.

### Standards

A cognitive support beyond WCAG; related to the W3C's guidance _Making Content Usable for People with Cognitive and Learning Disabilities_.

---

## Stop moving content

### What the user sees

Carousels, tickers, animations, animated GIFs and auto-playing videos stop, also those that would start later. Things that fade or slide in appear straight away in their final state. The Next and Back buttons of a carousel go on working, and a film that somebody starts plays.

### Who it helps

- People with vestibular disorders, for whom motion on screen can cause dizziness and nausea.
- People with ADHD and anxiety, for whom moving content pulls attention away.
- People with photosensitive epilepsy (part of the Seizure safe set).
- Screen reader users, because content that changes by itself moves the text out from under the reading cursor (part of the Screen reader set).
- Older adults and slower readers, who can't finish reading a carousel slide before it moves.

### How it works

```mermaid
flowchart TD
  A[On] --> B["CSS: animations jump to their end,<br/>transitions instant, smooth scroll off"]
  A --> C["Videos that play by themselves paused,<br/>now and when they come into view"]
  A --> D["Animations made by scripts: to their end,<br/>endless ones and SVG paused"]
  A --> S["Picture sliders of the usual scripts stopped:<br/>Bootstrap, Swiper, FlexSlider, Slick, Owl"]
  A --> E[Animated GIFs swapped<br/>for a still first frame]
  A --> F["Old marquee tickers stopped"]
  A --> G["Scripts asking prefers-reduced-motion<br/>now get 'reduce'"]
  H[Page adds new content later] --> I[Shared observer runs the same steps<br/>on the new nodes]
  J[Off] --> K[Resume exactly what<br/>the widget paused, nothing else]
```

Details that matter:

- **End state, not frozen.** Animations jump to their final frame. If they were simply frozen at the start, content that fades in would stay invisible.
- **GIFs keep their meaning.** The animated image stays in the page (hidden visually, still in the accessibility tree, so its alt text is still read), and a still frame is drawn in its place.
- **Each slider is asked in its own way.** No style sheet can hold a slider that a script moves. So the widget knows the five scripts most websites use, FlexSlider of the government's S3WaaS websites among them, and stops them through their own functions. Tested with the real scripts.
- **What the visitor presses counts.** A film plays and a slide moves in the second after a press on the page. A press on our own panel doesn't count, or slides would run on right after "Stop".
- **`<marquee>`** is obsolete but still common on older Indian government sites for scrolling notices. It ignores CSS animation rules, so it's stopped directly.
- **`prefers-reduced-motion`.** Well-built carousels and animation libraries check this media query. Reporting "reduce" to them stops motion the CSS can't reach.
- **Undo only undoes our own changes.** A video the user had paused stays paused.

Code: `packages/features/src/modules/pause-animation.ts`, `sliders.ts` next to it, and `packages/features/src/play.ts` (what plays, and what was pressed).

### Why we built it this way

WCAG 2.2.2 Pause, Stop, Hide requires a way to stop anything that moves automatically for more than five seconds. Many sites don't provide one, especially for news tickers and hero carousels. WCAG 2.3.3 (AAA) adds that motion triggered by interaction should be possible to turn off. The Vestibular Disorders Association documents how screen motion can trigger symptoms, and the reduced-motion setting in every major operating system exists because of it.

### UX and psychological review

- **The clearest benefit and the least downside** of all settings, which is why it is on the Main tab and in four of the eight ready-made sets.
- **Movement takes attention whether we want it or not.** Something that moves at the edge of the eye pulls the look away from the text, every time. Taking it away frees attention, it doesn't ask for any.
- **The person stays in control.** It stops what moves by itself, not what somebody starts. Otherwise people would have to switch the setting off to watch a film.
- **The label is concrete.** "Stop moving content" matches what happens.

### Limits

- Animation drawn by a page's own scripts on a `<canvas>`, or by timers that don't check `prefers-reduced-motion`, can't be stopped from outside. That includes sliders a website wrote itself.
- Animated pictures in the WebP, AVIF and PNG formats go on moving. From outside they look like any other picture. GIFs stop.
- Video content that flashes is paused, but if the person plays it again, it plays as made.

### Standards

2.2.2 Pause, Stop, Hide (A), supports 2.3.3 Animation from Interactions (AAA) and 2.3.1.

---

## Hide images

### What the user sees

Show, Hide decorative, Hide all.

- **Hide decorative:** hides images the site marked as decorative (empty `alt`, `role="presentation"` or `aria-hidden`) and background images.
- **Hide all:** hides every image, and in its place shows a dashed box with the image's own description, so the information isn't lost.

### Who it helps

People with ADHD, autism or anxiety who find images distracting; people with low vision for whom busy background images make text unreadable; people on slow or expensive mobile data who want a text-only page. "Hide decorative" is part of the ADHD and focus set.

### How it works

```mermaid
flowchart TD
  A{Option} -- Hide decorative --> B["img with alt='' or role=presentation<br/>or aria-hidden, plus background images"]
  A -- Hide all --> C[Every img, role=img, and background image]
  B --> D[Visually hidden with clip:<br/>still in the accessibility tree]
  C --> D
  C --> E{Image has a description?}
  E -- yes --> F[Insert a box with the description,<br/>aria-hidden so it isn't read twice]
  E -- no --> G[Nothing shown in its place]
```

Images are hidden _visually only_, with the same technique as a screen-reader-only class. They stay in the accessibility tree, so screen reader output doesn't change. The description boxes are hidden from screen readers because those users already hear the alt text.

Code: `packages/features/src/modules/hide-images.ts`.

### Why we built it this way

Harp and Mayer (1998) showed that interesting but irrelevant pictures, which they called "seductive details", measurably reduce how much people understand and remember of the main content. Decorative images are exactly that. Hiding them reduces distraction without losing information, because the site has told us they carry none.

"Hide all" goes further, and would lose information, so it shows each image's description in its place.

### UX and psychological review

Two levels give people a safe first step ("decorative") and a stronger one. The description box uses a dashed border and italics so it's clearly a stand-in, not page content.

### Limits

- It relies on the site marking decorative images correctly. A decorative image with a long, useless alt text will be treated as meaningful.
- Images with no alt at all leave nothing in their place under "Hide all". That's a site failure (WCAG 1.1.1); we don't invent descriptions.

### Standards

A cognitive support beyond WCAG; respects 1.1.1 Non-text Content by never removing images from the accessibility tree.
