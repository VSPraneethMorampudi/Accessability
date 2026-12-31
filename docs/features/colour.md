# Colour

Six settings on the **Colour** tab change colour: page colours, colour strength, the colour-blind filter and its strength, underlined links and boxed headings. Page colours are also the second setting on the Main tab. Colour changes are powerful and also the easiest to get wrong, so this page spends more time on what can go wrong than the others do.

---

## Page colours

### What the user sees

Five small pages to choose from, each drawn in its colours: Normal, Dark, Light, Peach, Invert. "Normal" shows the site's real colours.

| Option | Background                                            | Text  | Links               | Focus ring     |
| ------ | ----------------------------------------------------- | ----- | ------------------- | -------------- |
| Dark   | Black                                                 | White | Yellow (#ffeb3b)    | 3 px yellow    |
| Light  | White                                                 | Black | Blue (#0000cc)      | 3 px blue      |
| Peach  | Warm peach (#edd1b0)                                  | Black | Dark blue (#0000aa) | 3 px dark blue |
| Invert | Page colours inverted, photos and videos kept natural |       |                     |                |

The panel itself changes with it, so nobody who needs a dark screen opens a white panel.

### Who it helps

People with low contrast sensitivity (cataracts, glaucoma, diabetic retinopathy, ageing eyes), people with photophobia or migraine who need a dark screen, people with dyslexia and others who find black on pure white glaring, and anyone on a sun-washed phone screen.

### How it works

```mermaid
flowchart TD
  A[User picks a page colour] --> B{Which?}
  B -- Dark, Light or Peach --> C["Every element in body:<br/>background, text and border colours<br/>forced to that set; shadows, gradients and<br/>pictures behind words removed"]
  C --> D[Links get their own colour<br/>so they stay recognisable]
  B -- Invert --> E["Page filter: invert(1) hue-rotate(180deg)"]
  E --> F[Images, video, canvas, iframes<br/>inverted again, so photos look normal]
  E --> G[Canvas colour inverted separately,<br/>so no white-on-white gaps]
  B -- any --> H{Windows High Contrast<br/>or forced colours on?}
  H -- yes --> I[Filters switched off:<br/>the operating system's colours win]
```

Site owners can exclude parts of the page (for example a map or a brand logo) with the `exclude` setting, and those parts keep their colours.

Code: `packages/features/src/modules/contrast.ts`, rules in `packages/core/src/page-css.ts`.

### Why we built it this way

WCAG 1.4.3 (AA) asks for 4.5:1 contrast for body text and 1.4.6 (AAA) for 7:1. Dark and Light give 21:1 for text, the maximum possible, and Peach gives 14:1. Many sites fail 1.4.3 for grey-on-white text, placeholder text and text over images; this control fixes that for the person using it, whatever the site did.

**Why offer both dark and light:** people need different things. Many with photophobia or migraine need dark backgrounds. But many with cataracts or astigmatism see white text on black "glow" and blur (halation), and read better with black on white. In WebAIM's [survey of people with low vision](https://webaim.org/projects/lowvisionsurvey2) (2018) about half used a high contrast mode, and seven in ten of those preferred light text on dark. So there is no single best choice, and the Low vision set, which picks Light, says nothing about the other half: Dark is one tap away.

**Why peach:** Rello and Bigham (ASSETS 2017) timed 341 people, 89 of them with dyslexia, on ten background colours. Warm ones such as peach, orange and yellow helped both groups, and cool ones such as blue-grey made reading slower. We use the exact peach of that study. Two cautions: it was one study with short texts, and a later student study with one shade of yellow found no benefit. So Peach is offered, and no ready-made set turns it on.

**Why links get yellow or blue:** forcing every colour to one pair would make links indistinguishable from text. Yellow on black and blue on white or peach (9:1) are high-contrast and match the long-standing conventions people with low vision already know from Windows high-contrast themes.

**Why pictures behind words go, and others stay.** Many cards have a light gradient or a photo behind their text. Forcing only the colours left white text on a light gradient, which was worse than before. So wherever there is text, what is behind it goes. An empty box with a background picture is something else: an icon, a logo, a picture. It stays, and so does the arrow of a drop-down list.

**Why Invert re-inverts media:** inverting a whole page turns faces in photos into negatives, which is unsettling and makes images useless. Inverting images a second time restores them.

### UX and psychological review

This changes the whole page at once, which can be startling. The panel doesn't dim the page, so people see the result while they choose. The change is announced, the button shows how many settings are on, and Undo and Reset all are always in view at the bottom of the panel. "Page colours" replaced the label "Contrast", which means little to people who don't work with screens. When the operating system's forced-colours mode is on, we step aside, because people who set that up have already chosen their colours and the widget shouldn't fight them.

### Limits

- Charts and diagrams that rely on colour can lose meaning in Dark, Light or Peach, because every background is forced to one colour.
- Text inside images doesn't change.
- An icon that a site draws as the background of a box with words in it goes away with the background. The words stay.
- With Invert, pictures behind text stay. Hide images, on the Reading tab, removes them.

### Standards

1.4.3 Contrast (Minimum) (AA), 1.4.6 Contrast (Enhanced) (AAA), 1.4.8 Visual Presentation (AAA, colours the reader can choose), 1.4.11 Non-text Contrast (AA, for borders and focus rings).

---

## Colour strength

### What the user sees

Normal, Calm (half saturation), Strong (double), No colour (greyscale).

### Who it helps

- **Calm:** people with migraine, sensory sensitivity, autism or anxiety who find bright, saturated pages overwhelming, and people with photosensitive epilepsy (part of the Seizure safe set).
- **Strong:** some people with mild colour weakness or low contrast sensitivity, for whom pale pastel colours wash out.
- **No colour:** people who find colour distracting, and site owners checking that nothing relies on colour alone.

### How it works

```mermaid
flowchart LR
  A["Calm: saturate(0.5)<br/>Strong: saturate(2)<br/>No colour: grayscale(1)"] --> F
  B["Invert: invert + hue-rotate"] --> F
  C["Colour-blind filter: url(#a11yw-…)"] --> F
  F["One combined CSS filter<br/>on the body's top-level blocks"]
```

Invert, colour strength and the colour-blind filter all use CSS `filter`. If each set the property separately, the last one would win and the others would silently stop working. So each writes its own CSS variable, and one rule combines them in a fixed order. Any combination works.

### Why we built it this way

Reducing saturation lowers the visual intensity of a page without changing its layout or which colours are which, so meaning carried by colour is mostly kept. For seizure safety it adds to stopping motion: saturated red is singled out in WCAG 2.3.1's "red flash" threshold because it's especially likely to provoke seizures.

### UX and psychological review

The names describe effects ("Calm", "Strong") rather than percentages or conditions. "No colour" is plainer than "greyscale" for people who don't know the word.

### Limits

Greyscale removes colour information, so anything the site shows only by colour (red error, green success) becomes harder to tell apart. That's why the Colour blindness set uses a correction filter, not greyscale.

### Standards

Supports 1.4.1 Use of Color and 2.3.1 Three Flashes or Below Threshold.

---

## Colour-blind filter and filter strength

### What the user sees

**Colour-blind filter:** Off, Red-weak (protanopia), Green-weak (deuteranopia), Blue-weak (tritanopia).
**Filter strength:** Full, Mild. This only appears once a filter is chosen.

Colours shift so that pairs that looked the same (red and green status badges, for example) become distinguishable.

### Who it helps

People with colour vision deficiency. About 8% of men and 0.5% of women of Northern European descent have red-green deficiency (Birch, 2012), and Indian surveys report lower but similar-order rates. That's millions of people in India, most of whom have never been told which type they have.

### How it works

This is a correction ("daltonization") filter, not a simulation. It's the same three steps Android uses for its system colour correction:

```mermaid
flowchart TD
  I["Original colour I<br/>(converted to linear RGB)"] --> S["1. Simulate what the person sees:<br/>S = M x I<br/>(Machado et al. 2009 matrix for the type)"]
  S --> E["2. Find what was lost:<br/>error = I − S"]
  E --> C["3. Move the lost difference into<br/>channels the person can see:<br/>C = I + E x error"]
  C --> K{Filter strength}
  K -- Full --> F[Use C]
  K -- Mild --> G["Use I + 0.5 x (C − I)"]
  F --> B[Balance each row to sum to 1,<br/>so white and greys stay exactly the same]
  G --> B
  B --> X["SVG feColorMatrix,<br/>color-interpolation-filters = linearRGB"]
```

The three steps are folded into one 3 by 3 matrix per type and strength. The widget puts a hidden, zero-size SVG containing six `<filter>` elements (three types, two strengths) at the end of the page, and the page's combined filter points at the right one.

Code: `packages/features/src/modules/colour-filter.ts`.

### Why we built it this way

**Correction, not greyscale or simulation.** Greyscale removes colours the person can see. Simulation shows a normally sighted person what a colour-blind person sees, which is useful to designers and useless to the colour-blind person. Correction moves information into colours they can tell apart.

**Machado, Oliveira and Fernandes (IEEE TVCG, 2009)** is the most widely used physiologically based model of colour vision deficiency. It's the basis of the simulators in Chrome DevTools and Firefox, and of the colour correction in Android.

**Linear RGB, not sRGB.** The Machado matrices are defined in linear light. An earlier version applied them to gamma-encoded colours (the browser's default for SVG filters). We checked both against real page colours: in linear RGB, the red "error" and green "success" badges of an earlier demo site became 47% more distinct for a deuteranope than in sRGB, where the pair actually became slightly _harder_ to tell apart. So the filters declare `color-interpolation-filters="linearRGB"`.

**White stays white.** The published matrices are rounded to three decimals, which would tint white by about 0.1%. Each row is balanced to sum to exactly 1, so white, black and every grey pass through unchanged. Text stays as crisp as before.

**Two strengths.** iOS, Android and Windows all offer an intensity setting. Most people with colour vision deficiency are colour-_weak_ (anomalous trichromats) rather than colour-blind (dichromats). They need less shift, and full correction makes colours look unnatural to them. Mild applies half the correction.

**Safe before load.** A CSS filter pointing at an SVG that doesn't exist yet can blank the page in some browsers. The filter rule only activates when the filter SVG is present (`:has([data-a11yw="filters"])`), so a slow load never shows an empty page.

### How we checked it

- Unit tests check the matrix values, that every row sums to 1, and that Mild is exactly halfway.
- We compared colour differences (ΔE) of simulated before-and-after pairs for common UI colours, and checked rendered pixels in a real browser.
- A browser test checks that the filter attribute is linear RGB, that Filter strength is hidden until a filter is chosen, and that Mild switches to the mild filter.

### UX and psychological review

- Most people don't know their type. So the Colour blindness set starts with the most common (green-weak), and its note says to try another type if it doesn't help. Trying three options is quick.
- Filter strength uses progressive disclosure: it only appears when it can do something, so it doesn't add a confusing control for everyone else.
- The labels say "Red-weak" rather than "Protanopia". The technical names are in this document, not in front of users.

### Limits

- No filter can restore colour vision. It helps people tell some colours apart, and makes others look different from what they're used to.
- It can't help people with complete colour blindness (achromatopsia), who see no hue at all. Underlined links and the site's own non-colour cues help them.
- The filter changes how photos look too.

### Standards

Supports 1.4.1 Use of Color (A).

---

## Underline all links

### What the user sees

Every link on the page gets a thick underline: at least 2 px, offset slightly below the text.

### Who it helps

People with colour vision deficiency, low vision or low contrast sensitivity, for whom a link shown only by colour looks like plain text. Also people with cognitive disabilities, who benefit from a consistent, obvious signal of "you can click this".

### How it works

```mermaid
flowchart LR
  A[On] --> B[html gets a11yw-links]
  B --> C["a[href]: underline,<br/>thickness max(2px, 0.1em), offset 0.2em"]
```

### Why we built it this way

Links distinguished only by colour are one of the most common WCAG failures (1.4.1 Use of Color). An underline is the oldest and most recognised link signal on the web.

An earlier version added boxes and background tints to links. On real pages that boxed every menu item and logo, made the page much busier, and did more than the label promised. Now it does exactly what it says: an underline, and nothing else.

### UX and psychological review

- **A sign everybody knows** (a signifier, in Don Norman's words). Nobody has to learn what an underline means.
- **Never colour alone.** Where a site shows links only by colour, this adds the second signal.
- **No more than the label says.** The boxes of the first version made every page noisy. When everything stands out, nothing does.

### Limits

Elements that act as links but aren't `<a href>` (a `div` with a click handler, for example) aren't underlined, because we can't reliably tell them apart from other clickable things. That is also a site bug.

### Standards

Supports 1.4.1 Use of Color (A).

---

## Box all headings

### What the user sees

Every heading gets a dashed outline in its own text colour.

### Who it helps

People with attention difficulties, dyslexia or low vision who need to see the page's structure at a glance and skim to the right section. It's part of the ADHD and focus set.

### How it works

`h1` to `h6` and elements with `role="heading"` get a 2 px dashed outline, 4 px away from the text. Outline, not border, so nothing on the page moves.

### Why we built it this way

Skimming by headings is how most people read the web. Eye-tracking research by the Nielsen Norman Group repeatedly shows people scan headings and the first words of lines rather than reading every word. Making headings stand out supports this natural strategy. Using the heading's own colour means the outline always has the same contrast as the text it surrounds.

It also exposes how the site is really built: if something that looks like a heading isn't boxed, the site hasn't marked it as one, which is useful to accessibility testers too.

### UX and psychological review

- **It supports what people do anyway:** they scan, and stop where a heading fits. The frames turn the page into steps.
- **Figure and ground.** A dashed line is enough to lift a heading out of the text, and light enough not to look like a button.
- **Nothing moves,** so people keep their place when they switch it on.

### Limits

Text styled to look like a heading but not marked up as one isn't boxed. We don't guess, because guessing would show a structure that screen reader users don't get.

### Standards

Supports 1.3.1 Info and Relationships and 2.4.6 Headings and Labels.
