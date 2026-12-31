# Controls

These features help people move around a page, hit what they aim at and know where they are: bigger buttons, a bigger pointer, a clearer keyboard focus ring, a list of the page's headings, regions and links, a skip link, and experimental voice commands. In the panel they are on the **Controls** tab. In the code the group is called `navigation`.

The people who need these most often use the page in ways designers rarely test: keyboard only, a switch device, a shaking hand on a mouse, a screen magnifier showing a small part of the screen, or their voice.

---

## Make buttons bigger

### What the user sees

Everything people press or type into becomes at least 48 px high and wide: buttons, menu buttons, tabs, drop-down lists, text fields, and links that a site has styled as buttons. Checkboxes and radio buttons become at least 28 px.

### Who it helps

People with tremor, arthritis or limited hand movement, people with large fingers or on a small phone, people on a moving bus, and older adults. Part of the Senior citizen and Tremor sets.

### How it works

```mermaid
flowchart TD
  A[On] --> B[html gets a11yw-big-targets]
  B --> C{Is it something<br/>to press or type into?}
  C -- "button, select, textarea, summary, input,<br/>role button, tab or menuitem,<br/>link with btn or button in its class" --> D[min-height and min-width 48px]
  D --> G{"Stands in the line<br/>like a word?"}
  G -- yes --> H[Gets a box of its own,<br/>or height would mean nothing]
  C -- "checkbox or radio button" --> E[min 28px]
  C -- "link in a sentence" --> F[Left alone]
```

These are minimum sizes, so whatever is bigger already stays as it is. Code: `packages/features/src/modules/big-targets.ts` and the rules with `a11yw-big-targets` in `packages/core/src/page-css.ts`.

### Why we built it this way

WCAG 2.5.8 (AA) asks websites for targets of at least 24 px and 2.5.5 (AAA) for 44 px. Many sites have 20 px icons and links. In a lab study, 16 people with limited arm movement made about three times as many tapping errors on a touch screen as with a mouse, and the authors recommend at least 18 mm (Findlater and colleagues, CHI 2017). In another, people with limited movement kept getting better as buttons grew, while others stopped at 20 mm.

48 px is about 8 mm on a phone, so it falls short of what these studies recommend. It is the most that ordinary layouts take without breaking. Together with larger text, buttons grow further.

### UX and psychological review

- **Fitts's law:** the smaller a target, the longer it takes to hit and the more often it is missed. Size is the one part of that we can change from outside.
- **Fewer slips, less fear.** A wrong tap on a form can cost everything typed so far. People who have lived through that get slow and careful, or give up.
- **Known shapes stay.** Buttons get bigger, not different.

### Limits

- Links inside sentences keep their size. Enlarging them would tear the lines of text apart. WCAG makes the same exception.
- Things that only look like buttons (a `div` with a click handler) aren't changed, because we can't tell them from ordinary parts of the page.
- On some sites, rows of small icons get wider and wrap. "Undo" takes it back.

### Standards

Supports 2.5.8 Target Size (Minimum) (AA) and 2.5.5 Target Size (Enhanced) (AAA). It doesn't make a site conform, because it's off until somebody turns it on.

---

## Bigger pointer

### What the user sees

Normal, Black, White. The mouse pointer becomes a 48 px arrow, black with a white outline or white with a black outline.

### Who it helps

People with low vision who lose track of a small pointer on a large screen; people with tremor or limited hand control, for whom a small pointer that jumps around is hard to follow; older adults. Part of the Low vision, Senior citizen and Tremor sets.

### How it works

```mermaid
flowchart LR
  A[Black or White] --> B[html gets a11yw-cursor-black or -white]
  B --> C["Every element: cursor = 48px SVG arrow<br/>from a data URL, hotspot at its tip"]
```

The arrow is an inline SVG, so no extra file is fetched. The two-colour outline keeps it visible on both light and dark backgrounds.

### Why we built it this way

Windows, macOS, Android and ChromeOS all have pointer-size settings for the same reason. Many people don't know where those settings are, or use a shared or office computer where they can't change them. Offering two colours lets people pick the one that stands out against the site.

### UX and psychological review

- **Finding it is the first step.** People shake the mouse to find a small pointer, and lose what they were doing. A big one is found at a glance.
- **Two colours, not ten.** One stands out on light websites, one on dark ones. More would be a choice without a gain.

### Limits

- Over text fields and links, the site's own pointer shapes (I-beam, hand) are replaced by the arrow. People lose the "this is clickable" cue the hand gives, which is the price of a cursor they can see.
- On touch screens there's no pointer, so nothing changes.
- It makes the pointer easier to see, not the target easier to hit. That is what "Make buttons bigger" is for.

### Standards

A motor and vision support beyond WCAG.

---

## Make the keyboard focus easier to see

### What the user sees

Whatever has keyboard focus gets a thick blue ring (4 px, #0b5fff) with a white halo around it (7 px), set slightly away from the element.

### Who it helps

Keyboard users, switch users and people using voice control, who all depend on seeing where focus is. Also people with low vision, for whom the browser's default thin focus ring (or a site that removed it) is invisible. Part of the Tremor set.

### How it works

```mermaid
flowchart LR
  A[On] --> B[html gets a11yw-focus-outline]
  B --> C[":focus-visible: 4px blue outline,<br/>3px offset, 7px white halo"]
```

It uses `:focus-visible`, so the ring shows for keyboard focus but not after a mouse click, which is how browsers decide anyway.

### Why we built it this way

WCAG 2.4.7 Focus Visible requires a visible focus indicator, and 2.4.13 Focus Appearance (AAA) describes a good one: at least as thick as a 2 px perimeter, with at least 3:1 contrast between focused and unfocused states. Many sites remove the browser's outline for looks and never replace it, making them unusable by keyboard. The blue-and-white pair has strong contrast against both light and dark backgrounds, so it works on any colour scheme. The page colours Dark, Light and Peach have their own matching rings (yellow and blue).

### UX and psychological review

- **"You are here."** Without it, people who use the keyboard work in the dark: they press Enter and find out afterwards what they pressed.
- **Two colours in one ring,** so it shows on every background without anybody having to choose.
- **It keeps its distance.** The ring stands away from the element, so it covers neither the words nor the frame.

### Limits

Elements that can't receive focus can't show it. If a site builds a "button" from a `div` without `tabindex`, keyboard users can't reach it at all; that's a site failure we don't paper over.

### Standards

2.4.7 Focus Visible (AA), supports 2.4.13 Focus Appearance (AAA).

---

## Page structure

### What the user sees

"Show page structure" opens a dialog listing the page's **headings**, **regions** (landmarks such as main, navigation, search) or **links**. A choice at the top switches between the three lists. Choosing an item closes the dialog and moves focus straight to that place on the page.

### Who it helps

Keyboard and switch users, who can jump to a section in one action instead of pressing Tab dozens of times; screen reader users, as a quick overview (similar to their own elements list); people with cognitive disabilities who want to see how a page is organised before reading. The notes of the Screen reader and Tremor sets both point to it.

### How it works

```mermaid
flowchart TD
  A[Open page structure] --> B[Collect from the page as it is now]
  B --> C["Headings: h1 to h6 and role=heading, with level"]
  B --> D["Regions: main, nav, search, aside, and header/footer<br/>at page level, form/section only if named"]
  B --> E[Links: visible links with their names]
  C --> F[Dialog shows one list at a time]
  D --> F
  E --> F
  F --> G[User picks an item]
  G --> H{Can it take focus?}
  H -- yes --> I[Focus it and scroll to it]
  H -- no --> J["Add tabindex=-1, focus it,<br/>remove tabindex when focus leaves"]
```

It's read-only. It describes the page as the site built it, and never adds or changes ARIA. The temporary `tabindex` is the only change, and it's removed as soon as focus moves on.

Code: `packages/features/src/modules/page-structure.ts`, dialog in `packages/ui/src/structure.ts`.

### Why we built it this way

WCAG 2.4.1 Bypass Blocks requires a way to skip repeated content. Screen reader users get this from their software's headings and landmarks lists, and WebAIM's screen reader surveys have long shown that navigating by headings is the most common way they find information. Sighted keyboard users have no such tool built into the browser. This gives them one.

Only _named_ forms and sections are listed as regions, matching how browsers expose them as landmarks. Listing every unnamed section would fill the list with meaningless entries.

### UX and psychological review

Seeing a page's outline before reading supports the "overview first, then detail" strategy that reduces disorientation. If the list of headings is empty or confusing, that tells the user (and any auditor) something real about the site.

### Limits

It can only show what the site marked up. Text that looks like a heading but isn't one won't appear.

### Standards

Supports 2.4.1 Bypass Blocks (A), 2.4.6 Headings and Labels (AA), 1.3.1 Info and Relationships (A).

---

## Skip to main content

### What the user sees

Nothing, until they press Tab on a page. The first Tab shows a black "Skip to main content" link in the top-left corner. Pressing Enter moves focus to the main content.

This isn't a control in the panel. It's added automatically when the site needs it, and a site owner can turn it off.

### Who it helps

Keyboard and switch users, who otherwise have to Tab through every menu item on every page before reaching the content.

### How it works

```mermaid
flowchart TD
  A[Widget starts] --> B{Any of the first 5 in-page links<br/>already says skip, main or content?<br/>English or Hindi}
  B -- yes --> C[Site has its own skip link:<br/>add nothing]
  B -- no --> D{"Find a target: main, role=main,<br/>#main, #main-content, #content,<br/>.content, article, h1"}
  D -- none --> E[Add nothing]
  D -- found --> F[Insert link as first item in body,<br/>hidden until focused]
  F --> G[Enter: add tabindex=-1 to target<br/>if needed, focus it, scroll to it]
```

### Why we built it this way

Skip links are the most common way of meeting WCAG 2.4.1, and many Indian government sites built on older templates lack one or have a broken one. We don't add a second one when the site already has its own, because two skip links in a row confuse people. The link is visible when focused (keyboard users need to see what they're activating) and hidden otherwise, so it doesn't change the site's design for mouse users.

### UX and psychological review

- **Efficiency for people who pay for every step.** With a mouse, a menu of thirty links costs nothing. With the keyboard it costs thirty presses, on every page.
- **There when it is needed.** It appears with the first press on Tab and is invisible for everybody else.
- **One, never two.** Two skip links in a row would be one more thing to work out.

### Limits

- If the target guess is wrong (a site uses `.content` for something other than the main content), the link jumps to the wrong place. Site owners can turn the link off.
- This is the one place the widget adds something to the page's keyboard order. It's clearly labelled, it's a standard pattern, and it's removed when the widget is removed.

### Standards

2.4.1 Bypass Blocks (A).

---

## Voice commands (experimental)

### What the user sees

A setting, off by default, and only present if the site owner enables it. While on, the person can control the page by speaking, in English or Hindi:

| Say                                                | What happens                                 |
| -------------------------------------------------- | -------------------------------------------- |
| "scroll down" / "नीचे जाओ", "scroll up" / "ऊपर जाओ" | Scrolls most of a screen                     |
| "go to top", "go to bottom"                        | Jumps to the top or bottom                   |
| "go back" / "पीछे जाओ"                              | Browser back                                 |
| "next" / "आगे", "previous" / "पिछला"                | Moves keyboard focus, like Tab and Shift+Tab |
| "click Apply now" / "Apply now क्लिक करो"           | Clicks the visible element with that name    |
| "type my name" / "… लिखो", "लिखो …"                | Types into the focused field                 |
| "clear field" / "मिटाओ"                            | Clears the focused field                     |
| "read page" / "पेज पढ़ो", "stop" / "रुको"             | Starts or stops read aloud                   |
| "open menu" / "मेनू खोलो"                            | Opens the site's collapsed menu              |
| "open accessibility", "close"                      | Opens or closes the panel                    |

### Who it helps

People who can't use a mouse or keyboard easily: people with paralysis, severe arthritis, tremor or repetitive strain injury, and people whose hands are busy.

### How it works

```mermaid
flowchart TD
  A[User turns it on] --> A2[Show and announce the help line:<br/>example phrases]
  A2 --> B[Browser speech recognition starts,<br/>in the page language]
  B --> C[Final phrase heard]
  C --> V[Show and announce: Heard: phrase]
  V --> D{"Starts with click, press, tap,<br/>type, write, or ends with क्लिक करो?"}
  D -- yes --> E["Act on the words that follow:<br/>exact name match first,<br/>then the shortest name containing them"]
  D -- no --> F{Matches a fixed phrase?<br/>longest phrases checked first}
  F -- yes --> G[Run it]
  F -- no --> H[Ignore]
  I[Recognition stops after silence] --> J{Still on?}
  J -- yes --> B
  J -- "ends at once five times in a row,<br/>for example without a connection" --> K[Say that it stopped,<br/>and how to try again]
```

Code: `packages/features/src/modules/voice-commands.ts`.

### Why we built it this way

Operating systems have full voice control (Windows Voice Access, macOS and iOS Voice Control, Android Voice Access), and people who depend on voice should use those. This feature is for people who don't have them set up, or are on a shared computer. Commands use the names people see on screen ("click Apply now"), which matches WCAG 2.5.3 Label in Name: if the visible label and the accessible name match, voice users can say what they see.

**Why it's off, and locked off for government sites.** In Chrome, speech recognition sends the microphone audio to Google's servers. That's a third-party data flow a government site's privacy promise doesn't allow, so the government preset disables it entirely. For other sites it needs two opt-ins: the site owner enables the feature, and the user turns it on.

**Saying where the audio goes, before it's turned on.** Under the switch, the panel says: "Uses your browser's speech recognition. In Chrome and Edge, what you say is sent to Google or Microsoft to be turned into text. Nothing is sent by this website." The switch points to that note with `aria-describedby`, so screen reader users hear it before they decide. Site owners who enable voice commands should also mention it in their privacy notice.

**It must not go deaf.** Somebody who can't use their hands has no other way to switch it on again. So it listens for as long as it is on, however long the silences are, and says so if it has to give up. An earlier version stopped after fifty silences, without a word.

**Typing has to count.** Fields made with React and similar tools ignore text that a script puts in the ordinary way. The widget enters it the way the browser does when somebody types. It also works in fields for e-mail addresses and numbers.

**Feedback you can see.** The example phrases, "Heard: …" for each phrase, and problems such as "Couldn't find Apply now on this page" appear in a message by the accessibility button and are announced. Earlier they were only announced, which left out people who use voice control because they can't use their hands but can see the screen fine, and anyone without a screen reader running.

### UX and psychological review

- **People say what they see.** Commands use the words on the screen, so there is no list to learn.
- **They see what was heard.** "Heard: click apply now" tells a wrong word from a missing button, and that is the difference between trying again and giving up.
- **Consent before, not after.** Where the voice goes is said next to the switch, not in a privacy notice.

### Limits

- It depends on the browser's speech recognition. Firefox doesn't support it, and accuracy varies with accent, background noise and microphone.
- Hindi recognition quality varies by browser.
- It's labelled experimental because we haven't tested it with voice-control users yet.

### Standards

Supports 2.5.3 Label in Name (A) by using visible names.
