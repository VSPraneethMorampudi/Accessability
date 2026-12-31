# The panel itself

Before any feature can help anyone, a person has to find the button, open it, understand what's inside, and feel safe trying things. Most accessibility widgets fail here, not in the features. This page covers the parts of the widget that every visitor touches.

## Two ideas behind the design

**The page is the preview.** Every setting changes the page at once, so the panel never covers or dims more of it than it has to. On a computer it is a narrow column at the side. On a phone it is a sheet over the lower two thirds, with the page in view above it.

**Yellow means "you changed this", and nothing else is yellow.** It is the black on yellow of railway station boards and tactile paving, which people in India already read as "look here". It never carries meaning alone: a changed setting also gets a black frame, a word ("On") or a number. The site's own choice, "Normal", stays quiet even when it is the one picked.

The first version did the opposite. It dimmed the page by a third, covered 92% of a phone screen, and gave every setting the same strong colour, changed or not.

## The button

**What the visitor sees.** A button with a person and the word "Accessibility" in a corner of the screen. At the top of a page it also says what it is for: "bigger text, colours, read aloud". On phones the words sit under the picture, so the button stays small. When settings are on, a yellow badge says how many.

**Why there is a word.** A picture alone has to be learned. A word doesn't, and people who use voice control can say it. Phones use the same picture of a person, and in a [study of 2026](https://doi.org/10.3389/fcomm.2026.1808537) none of 16 older people knew it.

**Why it keeps the word "Accessibility".** Some people in the same study didn't know what that word leads to, so we wanted to replace it with everyday words. Then we found that Microsoft had gone the other way. It renamed "Ease of Access" to ["Accessibility"](https://blogs.windows.com/windowsexperience/2021/07/01/whats-coming-in-windows-11-accessibility/) in Windows 11, and gave the page [clearer descriptions](https://blogs.windows.com/windowsexperience/2021/10/04/making-windows-11-the-most-inclusively-designed-version-of-windows-yet/). It is also the word on phones, and the one people look for who already use such settings. So the button does both: the known word, and under it what it does.

**When it gets small.** The extra words go away as soon as somebody scrolls down to read, has opened the panel in this visit, or has a setting on. While they come and go, the picture and the word stay exactly where they are, so nothing jumps in the corner of the eye. A site that has switched read aloud off, for example, doesn't promise it on the button.

**One name at all times.** Screen readers and voice control always get the full name, "Accessibility: bigger text, colours, read aloud", whichever version can be seen. A name that changes while people scroll would be confusing to hear.

**Why the badge has a number.** People forget what they turned on, especially after a few days, and then think the site is broken ("why is everything peach?"). The badge is a constant, quiet sign that the change came from them. Screen readers hear the same thing at the end of the button's name: "… 2 settings on".

**Moving it.** Under Main, "Move this button to the left" puts the button and the panel on the other side. A site's chat button may sit in the same corner, and some people reach one side of the screen more easily than the other.

**It covers nothing that has focus (WCAG 2.4.11).** A floating button can sit on top of the thing a keyboard user just tabbed to. If the button or the player entirely covers the newly focused element, the widget scrolls that element into the clear.

```mermaid
flowchart TD
  A[Keyboard focus moves to a page element] --> B{Is it completely under<br/>the button or the player?}
  B -- no --> C[Do nothing]
  B -- yes --> D["scrollIntoView, block: center"]
```

## Opening and closing

The panel is a native `<dialog>` opened with `showModal()`. We chose the native element because it gives us, for free and on every current browser, the behaviour a hand-built modal gets wrong most often: the page behind becomes inert, Escape closes it, and screen readers announce it as a dialog.

```mermaid
sequenceDiagram
  actor U as Visitor
  participant T as Button, or a link on the page
  participant D as Panel
  U->>T: Click, Enter, or Alt+Shift+A
  T->>D: showModal()
  D->>D: Focus moves to the heading "Accessibility options"
  Note over D: Page behind is inert, and stays bright
  U->>D: Escape, Close, Alt+Shift+A,<br/>or a press on the page beside the panel
  D->>T: close(), focus returns to what opened it
```

Focus goes to the heading rather than the first control. A screen reader user hears where they are ("Accessibility options, dialog, heading level 2") instead of landing on a random setting, and a sighted keyboard user can Tab to the first control in one step.

Any element on the site with `data-a11yw-open`, or a link to `#a11yw-open`, also opens the panel. Sites put this in their footer or accessibility statement, which gives people a second, predictable way in. `data-a11yw-open="audio"` opens the panel on that tab, for example from a link next to a video. Escape in the search field leaves the search first, and closes the panel the second time.

## The layout

From top to bottom:

1. **The header:** title, search, language, close.
2. **Six tabs:** Main, Text, Colour, Reading, Sound and Controls. Each has a picture and a word, and a yellow number when settings in there are on.
3. **The settings** of the chosen tab.
4. **The status bar,** always in view: what is on, Undo, and Reset all.

**Main comes first** and holds what most people come for: text size, page colours, reading aloud, the reader view and stopping movement. Below them are the [ready-made sets](profiles.md), then the site's accessibility statement and contact links, and the settings of the button itself. The first version opened with eight tiles named after conditions and five closed sections, so not one real setting was in view.

**Tabs, not a long list to open and close.** Nothing moves under the pointer when a tab is chosen, the six words show at a glance what exists, and most tabs need little or no scrolling. The tabs follow the usual keyboard pattern: arrow keys, Home and End move between them. The panel remembers the tab until the page is left.

**Labels describe effects, not conditions.** The controls say "Make text bigger" and "Stop moving content", not "Low vision mode" or "Epilepsy mode". People shouldn't have to identify with a diagnosis to get help, and many who benefit have no diagnosis at all: a person in bright sunlight, someone with a migraine, a parent holding a baby in one arm. The ready-made sets are the one place we name conditions, because people look for them by name (see [ready-made sets](profiles.md)).

**Choices show what they do.** Text sizes are drawn at their size. Page colours are small pages in those colours, and "Normal" shows the site's real ones. Fonts are written in the font, and line and letter spacing are drawn. People judge visual settings by seeing them, not by reading their names.

**The icons** are from [Phosphor](https://phosphoricons.com), an open-source set, in its two-tone weight. The second tone turns yellow when a setting is on. We compared five open-source sets and Microsoft's photo-like 3D icons. The 3D icons weigh 15 to 43 KB each, blur at the size of a button, partly disappear on white, and can't follow high contrast colours. Pictures here have to work for people who see badly, so clear shapes beat realism.

## Finding a setting

```mermaid
flowchart TD
  A[Search button] --> B[The field takes the place of the tabs]
  B --> C[Match against names, options<br/>and everyday words, in the panel's language]
  C --> D{Any match?}
  D -- yes --> E[Show settings from all tabs under<br/>the name of their tab, then ready-made sets]
  D -- no --> F["Say so: No setting matches ..."]
  E --> G[Escape or Cancel]
  F --> G
  G --> H[Back to the same tab,<br/>focus on the search button]
```

With 24 settings on six tabs, somebody who knows what they want should get there directly, in their own words. So the search also knows words that aren't on the labels: "zoom" finds text size, "subtitles" finds captions, and "epilepsy" finds the ready-made set "Seizure safe". The number of matches is announced.

## The status bar: Undo and Reset all

Before anything is changed the bar says "Changes stay on this device." Then it counts: "1 setting on", "3 settings on".

- **Undo** takes back the last change, up to 30 of them, whatever made it: one setting, a ready-made set, or Reset all.
- **Reset all** returns everything to normal in one step and announces "All settings are back to normal."

This answers the two questions people have after a while: "did I change something?" and "how do I get back?". The bar stays in view on every tab, because a person who has made the page unreadable for themselves needs to find it without reading the whole panel.

Both buttons are always there and only switch between usable and not. So nothing jumps under the pointer of someone who presses twice, focus is never lost, and people see before they try anything that there is a way back.

## It follows the visitor's own settings

The panel takes on the page colour, the text size and the font the visitor chose, and stands still when they stopped movement. The first version ignored all of them: someone reading in dark colours at 200% opened a small white panel.

- **Colours.** Dark, light, peach and inverted have a matching panel. With the site's own colours it follows the device's light or dark mode.
- **Text size.** The panel's text grows half as fast as the page's, up to one and a half times, and never more than the screen has room for.
- **Contrast.** Every pair of colours is checked by a test: at least 4.5:1 for text and 3:1 for the edges of controls.

## Announcements and messages

Every change is announced politely through a live region inside the dialog ("Page colours: Dark"). It has to be inside: content outside a modal dialog is inert, and some screen readers ignore live regions there.

Problems are shown, not only announced. If read aloud can't find a voice, or somebody pressed "Read selected text" with nothing selected, a message appears above the status bar, where it is in view on every tab. When the panel is closed, a small message appears by the accessibility button. It stays for 15 seconds, and longer while the pointer or focus is on it (WCAG 2.2.1 Timing Adjustable).

We added this after a real failure: someone pressed "Read this page", heard nothing, and had no idea why. Silence is the worst possible error message for a feature about sound.

## Hiding the button

At the end of the Main tab, "Hide this button for this visit" removes the button. Some people find any floating element distracting, and some sites' layouts collide with it.

```mermaid
flowchart TD
  A[Hide this button for this visit] --> B[Button removed,<br/>message with Undo shown for 12 s]
  B --> C{Undo pressed?}
  C -- yes --> D[Button back]
  C -- no --> E[Hidden for this tab's visit only]
  E --> I[Next visit: button returns by itself]
  B --> K{Another way in on this page?<br/>A link of the site, or a keyboard}
  K -- no --> L[Nothing more is offered]
  K -- yes --> M["Second button: Don't show it again"]
  M --> N[Hidden from now on.<br/>The message names the way back]
  N --> O{A page without<br/>another way in?}
  O -- yes --> P[The button shows there]
```

**For this visit first.** The very first version hid it for good. Somebody who did that by accident had no way back unless they knew the shortcut. Losing the settings is a serious failure, so hiding for one visit is the first and easy step.

**Then for good, for those who mean it.** In a [study of 2024](https://doi.org/10.1145/3663548.3675650), most of the people asked were blind and had software of their own, and a toolbar that can't be switched off was one of their complaints. So the message after hiding offers "Don't show it again". It is offered only where something else opens the panel, and it says what: a link of the website by its name, or Alt+Shift+A on a device with a mouse. On a page with neither, the button comes back after three seconds. "Show the accessibility button again" is in the panel.

**What a website can do:** put a link to the panel in the footer. Then everybody can hide the button, also on a phone.

**Principles:** user control, and error prevention for the one mistake that would be hard to undo.

## Language

The panel follows the page's language (`<html lang>`). With two languages, one tap in the header switches to the other, and its name is written in its own script: "हिन्दी", "English". With more than two there is a list. If a single-page app changes language, the panel follows, unless the visitor has chosen one. A person's own choice always wins over a guess.

**With Bhashini.** Many government websites use Bhashini, the government's translation plugin. It changes the text where it stands and leaves the page marked as English. The panel now follows the language chosen there, if it speaks it. If not, it stays in the page's own language, because half of a Tamil panel would be worse than an English one.

**"Change page language"** is on the Main tab wherever a page has a language switch: Bhashini's button, or one the website names with `data-translate="#lang"`. It closes the panel, goes to the switch and opens its list. We don't translate anything ourselves, and we don't put a second list next to the website's own. One place for one thing, and we show the way to it. At the students' union quoted in [what people really use](gap-analysis.md#what-people-really-use), translation was among the tools used most. On pages without such a switch the entry isn't there.

## Phones

- The panel is a sheet from the bottom that covers about two thirds of the screen, so every change can be seen on the page above it. While searching it is full height, because the keyboard takes up the rest.
- Every control is at least 48 px high, twice what WCAG 2.5.8 asks for. Smaller targets are missed more often by people with tremor or limited movement.
- **Old websites made only for desktops.** Phones shrink such pages, often to less than half, and everything on them with it. The widget measures by how much and enlarges itself by the same factor. Without this, the button on exactly the sites that need it most would be the size of a grain of rice.

## Standards

| Criterion                                | How the panel meets it                                                        |
| ---------------------------------------- | ----------------------------------------------------------------------------- |
| 1.4.3 Contrast, 1.4.11 Non-text Contrast | Every colour pair is tested, in all colours a visitor can choose              |
| 1.4.10 Reflow                            | Fits 320 px on every tab, in both languages and with the largest text         |
| 2.1.1 Keyboard                           | Every control is a native button, radio, select or search field               |
| 2.2.1 Timing Adjustable                  | Messages stay while hovered or focused                                        |
| 2.4.3 Focus Order                        | Focus goes to the heading on open, and back to what opened the panel on close |
| 2.4.11 Focus Not Obscured                | What floats over the page scrolls focused content into the clear              |
| 2.5.3 Label in Name                      | The visible words are part of every control's name                            |
| 2.5.8 Target Size                        | Targets are 48 px, and never under 44 px                                      |
| 4.1.3 Status Messages                    | Changes are announced through a polite live region                            |
