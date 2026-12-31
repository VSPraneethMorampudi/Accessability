# Accessibility features: what they do, how they work, and why they're there

This folder describes every feature in the accessibility widget. For each one you'll find what the user sees, how the code makes it happen, who it is for, and the evidence that made us build it the way we did. Where the evidence is thin, we say so.

It is written for three groups of readers:

- **Product, UX and research colleagues** who need to know why a feature exists and how people are meant to experience it.
- **Developers** who need the flow before they read the code.
- **Accessibility auditors and procurement reviewers** who want to check our claims against WCAG 2.2, GIGW 3.0 and IS 17802.

## How to read these pages

Each feature section follows the same shape, so you can jump to the part you care about:

| Heading                     | What it answers                                                                                        |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| What the user sees          | The control in the panel and what changes on the page                                                  |
| Who it helps                | The people and situations it is for, in plain terms                                                    |
| How it works                | A flow chart, then a short walk through the code                                                       |
| Why we built it this way    | The research, standards and design reasoning                                                           |
| UX and psychological review | The UI and UX principles behind it: how it fits the way people think, decide and recover from mistakes |
| Limits                      | What it does not do, and where it could go wrong                                                       |
| Standards                   | The WCAG 2.2 success criteria it supports                                                              |

The diagrams are written in [Mermaid](https://mermaid.js.org/). GitHub and the VS Code Markdown preview draw them as pictures.

## The pages

1. [Architecture](architecture.md): how the widget is put together, how a setting travels from a click to the page, and the rules every feature follows.
2. [The panel itself](panel.md): the button, the tabs, search, status, undo, messages, hiding the button, language and the keyboard shortcut.
3. [Ready-made sets](profiles.md): the eight one-tap bundles and the reasoning behind each.
4. [Text](text.md): text size, easier-to-read font, bolder text, line spacing, letter and word spacing, shorter lines, text magnifier.
5. [Colour](colour.md): page colours, colour strength, the colour-blind filter, underlined links, boxed headings.
6. [Reading](reading.md): reader view, reading guide, dimming, stopping moving content, hiding images.
7. [Sound](sound.md): read aloud and its player, speaking speed, captions on or below the video, muting, sound alerts.
8. [Controls](navigation.md): bigger buttons, bigger pointer, focus outline, page structure, skip link, voice commands.
9. [Evaluation and evidence](evaluation.md): how we judged these features, what we have and haven't verified, and the plan for testing with real users.
10. [UI and UX principles](ux-principles.md): the ten principles behind the design, and for every feature the reason and the principle in one table.
11. [Comparison with other tools](gap-analysis.md): what others offer, what was missing here, what we added, left out and plan next.

## Every feature at a glance

| Feature (as labelled in the panel)    | Tab                 | Values                                   | Main WCAG 2.2 link         | Page                                                            |
| ------------------------------------- | ------------------- | ---------------------------------------- | -------------------------- | --------------------------------------------------------------- |
| Make text bigger                      | Main, Text          | Normal, 125%, 150%, 175%, 200%           | 1.4.4 Resize Text          | [text](text.md#make-text-bigger)                                |
| Space between lines                   | Text                | Normal, More, Much more, Most            | 1.4.12 Text Spacing, 1.4.8 | [text](text.md#space-between-lines)                             |
| Space between letters and words       | Text                | Normal, More, Much more, Most            | 1.4.12 Text Spacing        | [text](text.md#space-between-letters-and-words)                 |
| Shorter lines of text                 | Text                | On / off                                 | 1.4.8 Visual Presentation  | [text](text.md#shorter-lines-of-text)                           |
| Easier-to-read font                   | Text                | Normal, Clear, OpenDyslexic              | 1.4.8 Visual Presentation  | [text](text.md#easier-to-read-font)                             |
| Make text bolder                      | Text                | On / off                                 | (low vision support)       | [text](text.md#make-text-bolder)                                |
| Show text larger when I point to it   | Text                | On / off                                 | 1.4.4, 1.4.13              | [text](text.md#show-text-larger-when-i-point-to-it)             |
| Page colours                          | Main, Colour        | Normal, Dark, Light, Peach, Invert       | 1.4.3, 1.4.6, 1.4.8        | [colour](colour.md#page-colours)                                |
| Colour strength                       | Colour              | Normal, Calm, Strong, No colour          | 1.4.1, 2.3.1               | [colour](colour.md#colour-strength)                             |
| Colour-blind filter                   | Colour              | Off, Red-weak, Green-weak, Blue-weak     | 1.4.1 Use of Color         | [colour](colour.md#colour-blind-filter-and-filter-strength)     |
| Filter strength                       | Colour              | Full, Mild                               | 1.4.1                      | [colour](colour.md#colour-blind-filter-and-filter-strength)     |
| Underline all links                   | Colour              | On / off                                 | 1.4.1 Use of Color         | [colour](colour.md#underline-all-links)                         |
| Box all headings                      | Colour              | On / off                                 | 1.3.1, 2.4.6               | [colour](colour.md#box-all-headings)                            |
| Reader view                           | Main, Reading       | One-tap action                           | 1.3.2, 1.4.8               | [reading](reading.md#reader-view)                               |
| Reading guide                         | Reading             | Off, Line, Window                        | 1.4.8                      | [reading](reading.md#reading-guide)                             |
| Dim everything except what I point to | Reading             | On / off                                 | (cognitive support)        | [reading](reading.md#dim-everything-except-what-i-point-to)     |
| Stop moving content                   | Main, Reading       | On / off                                 | 2.2.2, 2.3.3               | [reading](reading.md#stop-moving-content)                       |
| Hide images                           | Reading             | Show, Hide decorative, Hide all          | (cognitive support)        | [reading](reading.md#hide-images)                               |
| Read this page / Read selected text   | Main, Sound         | One-tap actions                          | 1.4.8 (support)            | [sound](sound.md#read-aloud)                                    |
| Click any text to hear it             | Sound               | On / off                                 | 1.4.8 (support)            | [sound](sound.md#read-aloud)                                    |
| Speaking speed                        | Sound               | Slow, Normal, Fast, Faster               | 2.2.1 (pace)               | [sound](sound.md#speaking-speed)                                |
| Video captions                        | Sound               | Normal, Large, Large yellow, Extra large | 1.2.2 Captions             | [sound](sound.md#video-captions)                                |
| Show captions below the video         | Sound               | On / off                                 | 1.2.2 (support)            | [sound](sound.md#show-captions-below-the-video)                 |
| Mute all sound on this page           | Sound               | On / off                                 | 1.4.2 Audio Control        | [sound](sound.md#mute-all-sound-on-this-page)                   |
| Show an alert when sound plays        | Sound               | On / off                                 | 1.4.2 (support)            | [sound](sound.md#show-an-alert-when-sound-plays)                |
| Show page structure                   | Controls            | One-tap action                           | 2.4.1, 2.4.6               | [controls](navigation.md#page-structure)                        |
| Make buttons bigger                   | Controls            | On / off                                 | 2.5.8, 2.5.5               | [controls](navigation.md#make-buttons-bigger)                   |
| Bigger pointer                        | Controls            | Normal, Black, White                     | (motor and vision support) | [controls](navigation.md#bigger-pointer)                        |
| Make the keyboard focus easier to see | Controls            | On / off                                 | 2.4.7, 2.4.13              | [controls](navigation.md#make-the-keyboard-focus-easier-to-see) |
| Voice commands (experimental)         | Controls            | On / off, off in gov preset              | 2.5.3 (support)            | [controls](navigation.md#voice-commands-experimental)           |
| Change page language                  | Main                | One-tap action, on pages with a switch   | 3.1.1, 3.1.2 (support)     | [panel](panel.md#language)                                      |
| Skip to main content                  | (added to the page) | Automatic                                | 2.4.1 Bypass Blocks        | [controls](navigation.md#skip-to-main-content)                  |

## Four commitments that shape every feature

We keep coming back to these, so they are worth stating once.

1. **Presentation only, never "auto-fix".** The widget changes how the page looks and sounds for the person using it. It never adds alt text, ARIA roles or labels to the site, and it never claims the site is now compliant. Overlay products that do this have broken screen readers and misled site owners, and disabled users have said so loudly (see the [Overlay Fact Sheet](https://overlayfactsheet.com/)). Our honest value is user preference.
2. **Nothing starts by itself.** No feature speaks, plays, moves focus or opens a dialog without a deliberate action from the user. This matters most for screen reader users, whose own software must never be talked over.
3. **Every change can be undone exactly.** Each feature has an `apply` and a `remove`, and an automated test checks that `remove` puts the page back byte for byte.
4. **Settings stay on the device.** Choices are saved in the browser's local storage and nowhere else. There are no accounts, cookies, IDs or server calls for settings.
