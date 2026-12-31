# Ready-made sets

A ready-made set turns on several settings with one tap. There are eight, on the Main tab under the settings most people come for. In the code and the configuration they are called profiles. This page explains how they behave, why each set contains what it does, and the psychology that makes them worth having at all.

## Why they exist

The panel has 24 settings with more than 60 possible values. Most people who open it have never used an accessibility setting before, and many are already struggling with the page: that's why they opened the panel. Asking them to work out that "text spacing 2" plus "line height 1.8" plus "reading guide" is a good combination for their dyslexia is asking a lot.

Three well-established ideas back the design:

- **Choice overload.** More options make decisions slower and less satisfying (Hick's law for decision time; Iyengar and Lepper's 2000 study on choice and motivation). A short list of eight starting points is a far easier first decision than 24 separate settings.
- **Recognition over recall** (Nielsen's heuristics). People recognise "Dyslexia" or "Senior citizen" as describing them more easily than they can recall which visual adjustments would help.
- **Good defaults.** People tend to stick with a sensible starting point and adjust from there (the default effect, well documented in behavioural economics). So the set is a starting point, and every setting inside it can still be changed.

## How they behave

```mermaid
flowchart TD
  A[Visitor taps a set] --> B{Is another set,<br/>or this one, already on?}
  B -- yes --> C[Take back what that set turned on,<br/>except what the visitor changed since]
  B -- no --> D
  C --> D{Was it this one?}
  D -- yes --> E[Announce: profile off]
  D -- no --> F[Turn on the settings of the new set,<br/>skipping any the site disabled]
  F --> G[Tile is marked, the status bar<br/>counts the settings that are on]
  G --> H{Is there a note?}
  H -- yes --> I[Show it right under the tile]
```

- **What you chose yourself stays.** Trying a set changes only the settings in it. Turning it off, or switching to another, takes back only what the set turned on. The first version reset everything first: someone who read at 200% and tried "Dyslexia" lost their text size without a word.
- **One set at a time.** Choosing a second one replaces the first rather than stacking on it. Stacking "Low vision" and "Seizure safe" would mix light contrast with reduced saturation in ways nobody designed or tested.
- **Every setting stays editable.** The set is a starting point, not a lock.
- **Undo works too.** One tap turns several settings on, so one tap on Undo takes all of them back.
- **No set turns on speech.** Speech must only ever start from an explicit action, because it can talk over a screen reader and because sound in a public place can embarrass someone.
- **Tiles are toggle buttons** with `aria-pressed`, so screen readers say "pressed" or "not pressed".

## The eight sets

### Low vision

**Turns on:** text 150%, light high contrast, big black pointer.

**Who it's for:** people with reduced acuity or contrast sensitivity: cataracts, glaucoma, diabetic retinopathy, macular degeneration, or simply ageing eyes.

**Why these three:** they mirror what phones and computers offer first in their own vision settings (larger text, increased contrast, a bigger pointer), so the result feels familiar. We use _light_ contrast rather than dark because many people with low vision, particularly with cataracts or astigmatism, find white text on black blurs and "glows" (halation). Those who prefer dark can switch with one tap.

**What we left out, and why:** boxed links and headings. On a page that's already enlarged, boxes everywhere become visual noise and push content further apart. The Colour blindness set marks links instead, where it actually solves a problem.

### Screen reader user

**Turns on:** mute all sound, stop moving content. Nothing visual changes.

**Who it's for:** blind and low-vision people using a screen reader such as NVDA, JAWS, TalkBack or VoiceOver.

**Why so little:** a screen reader user's own software already reads the page, and it is far better at it than any website widget. The worst thing a widget can do is compete with it. So this set removes only the two things that actively fight a screen reader:

1. Sound that plays by itself, which talks over the synthetic speech (WCAG 1.4.2).
2. Content that changes on its own, like carousels and tickers, which moves the text out from under the reading cursor.

The note shown with this set says exactly that, and has buttons for the two tools that genuinely help a screen reader user on a cluttered page: reader view and the list of headings, regions and links. It also points sighted people who just want the page read aloud to "Read this page", because some people choose this set thinking it means "read to me".

**Why not more:** many overlay products ship a "screen reader mode" that injects ARIA and rewrites the page. Screen reader users have consistently reported that this breaks pages they could otherwise use (see the [Overlay Fact Sheet](https://overlayfactsheet.com/) and WebAIM's screen reader user surveys). Doing nothing visible, and saying so, is the respectful choice.

### Senior citizen

**Turns on:** text 125%, line spacing 1.8, bigger buttons, stop moving content, big black pointer.

**Who it's for:** older adults, many of whom have several mild changes at once rather than one serious impairment: presbyopia, slower visual processing, less precise mouse control, and less patience for things that move.

**Why these:** a moderate text increase (125%, not 150%) keeps page layouts recognisable, which matters for people who rely on remembering where things are. Extra line spacing reduces the chance of skipping or repeating a line. Bigger buttons are easier to hit with less precise hands, with a mouse or a finger. Stopping animation removes the pressure of carousels that move before a sentence is finished. The large pointer helps people who lose track of a small arrow on a big screen.

### Dyslexia

**Turns on:** Clear font (Atkinson Hyperlegible), letter and word spacing "Much more", line spacing 1.8, shorter lines, reading guide line.

**Who it's for:** people with dyslexia and others who find dense text hard to track.

**Why these, and why not OpenDyslexic by default:** the strongest evidence for helping dyslexic readers is about _spacing_, not special letter shapes. Zorzi and colleagues (PNAS, 2012) found extra letter spacing improved reading speed and accuracy in dyslexic children. Studies of fonts designed for dyslexia have not found a benefit: Rello and Baeza-Yates (ASSETS 2013) found OpenDyslexic performed no better than standard sans-serif fonts, and Wery and Diliberto (Annals of Dyslexia, 2017) found no improvement in reading rate or accuracy. Kuster and colleagues (Annals of Dyslexia, 2018) found the same for the Dyslexie font. So the set uses a clear, well-tested sans-serif with generous spacing. OpenDyslexic is still offered under "Easier-to-read font", because some people simply prefer it, and preference matters for how long someone keeps reading.

Shorter lines are included because the jump from the end of a long line back to the start of the next one is where people lose their place. WCAG 1.4.8 asks for no more than 80 characters; we use about 65.

The reading guide is included for the same reason. Its evidence is weaker (see [Reading guide](reading.md#reading-guide)), which is why it's a thin ruler under the line and easy to switch off.

### ADHD and focus

**Turns on:** dim everything except what I point to, stop moving content, hide decorative images, box all headings.

**Who it's for:** people with ADHD, and anyone tired, anxious or easily pulled away by busy pages.

**Why these:** each removes a source of involuntary attention capture or adds structure. Moving things grab attention whether we want them to or not; it's how the visual system works. Decorative images are what Harp and Mayer (1998) called "seductive details": interesting but irrelevant material that measurably reduces understanding of the main content. Dimming the rest of the page reduces the number of things competing for attention (cognitive load theory, Sweller 1988). Boxed headings make the page's structure visible at a glance, so it's easier to decide where to go.

### Tremor or limited movement

**Turns on:** bigger buttons, big black pointer, stronger keyboard focus ring. Note: use Page structure to jump to any heading or region.

**Who it's for:** people with tremor, Parkinson's disease, arthritis, or limited hand movement, including many keyboard-only and switch users.

**Why these:** a finger or a pointer that shakes needs something bigger to land on. In a lab study, 16 people with limited arm movement made about three times as many tapping errors on a touch screen as with a mouse, and the authors recommend touch targets of at least 18 mm (Findlater and colleagues, CHI 2017). Our 48 px is about 8 mm on a phone. That helps, but it isn't enough for everybody. A bigger pointer is easier to keep track of while it shakes. A clear focus ring tells keyboard and switch users exactly where they are, which saves presses. The note points to Page structure because jumping straight to a heading takes one action, while tabbing to it can take dozens.

**A limit we're honest about:** links inside sentences keep their size, because enlarging them would tear the text apart, and so do things that only look like buttons. Target size is still the site's job (WCAG 2.5.8).

### Seizure safe

**Turns on:** stop moving content, colour strength "Calm" (half saturation).

**Who it's for:** people with photosensitive epilepsy, and people with migraine or vestibular disorders who are affected by motion and intense colour.

**Why these:** flashing and rapid motion are the main triggers for photosensitive seizures, and saturated red flashes are considered especially risky, which is why WCAG 2.3.1 has a separate "red flash" threshold. Stopping animation removes most motion. Reducing saturation lowers the intensity of any colour change that remains.

**A limit we're honest about:** the widget can't stop a flashing video's pixels from flashing. It pauses videos and animated GIFs and stops CSS animation, but content drawn by a page's own scripts on a canvas may still move. The panel says so under the set once it is on. The site itself must meet WCAG 2.3.1.

### Colour blindness

**Turns on:** colour-blind filter "Green-weak" (deuteranopia), underline all links. Note: if the filter doesn't help, try another under Colour.

**Who it's for:** people with colour vision deficiency. About 8% of men and 0.5% of women of Northern European descent have red-green deficiency (Birch, 2012); surveys in India report lower but similar-order figures.

**Why these:** green-weak is the most common type, so it's the most likely first guess to help. Underlined links fix the single most common colour-only problem on the web: links shown only by colour (WCAG 1.4.1). The note exists because the filter type may be wrong for the person, and they need to know a better one could be one tap away.

**Why not greyscale:** an earlier design used greyscale here. That removes the colours the person _can_ see. A correction filter that moves the lost difference into colours they can see is more useful (see [Colour-blind filter](colour.md#colour-blind-filter-and-filter-strength)).

## Psychological review of the names

Naming conditions risks making people feel labelled, and some people won't pick a set named after a condition they don't consider themselves to have ("I'm not disabled, I just need bigger text"). We weighed this against findability. The sets are no longer the first thing people see: the everyday settings come first, for everyone. Each tile pairs the condition with a plain description of the effect ("Senior citizen: Bigger text and buttons, calmer page"), so people can choose by either. The individual controls never name conditions. Whether the names land well with Indian users, in English and Hindi, is one of the first things the [research plan](evaluation.md#plan-for-testing-with-people) tests.
