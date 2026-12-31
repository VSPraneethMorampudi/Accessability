# Sound

The **Sound** tab does two opposite jobs. Read aloud _adds_ sound for people who find reading hard. Mute, sound alerts and captions _control or replace_ sound for people who can't hear it, can't use it, or have it talking over their screen reader. Both come down to one rule: **sound only ever starts because the person asked for it.**

---

## Read aloud

### What the user sees

At the top of the Sound tab:

- **Read this page** reads the page's main content from the top. It is also on the Main tab.
- **Read selected text** reads whatever the person has selected.
- **Click any text to hear it** is a setting. While it's on, readable blocks show a dashed outline on hover, and clicking a paragraph, heading, list item or table cell reads it. Links, buttons and form fields still behave normally.

As soon as the voice starts, the panel closes and a player appears at the bottom of the page with five buttons: Back, Pause, Next, Speed and Stop. Focus is on Pause. The sentence being read is highlighted in yellow, and the page scrolls to keep it in view, clear of the player.

### Who it helps

People with dyslexia and other reading difficulties, people with low vision who can see the page but tire reading it, people with limited literacy, people reading in their second language, older adults, and people with cognitive disabilities.

Screen reader users don't need it: their screen reader does this far better. So it never starts by itself. It moves focus in one case only: when somebody pressed "Read this page" or "Read selected text" in the panel, focus goes to Pause as the panel closes.

### How it works

```mermaid
flowchart TD
  A[Read this page] --> B{"main or article?"}
  B -- yes --> C[Read that]
  B -- no --> D[Read body, skipping<br/>nav, header, footer, aside]
  C --> E
  D --> E[Collect visible text in reading order]
  E --> F["Skip buttons, labels, tabs, menus<br/>(controls, not content)"]
  F --> G[Separate text in different boxes<br/>with a line break, touching inline<br/>elements with a space]
  G --> H[Split into sentences<br/>Intl.Segmenter, knows the Hindi danda]
  H --> I[Split each sentence where the<br/>script changes: Latin, Devanagari,<br/>Tamil, Bengali and all others in India]
  I --> J[Pick a language per piece:<br/>the one the page names, if its letters fit,<br/>else the main language of the letters]
  J --> K["Prefer Indian voices on Indian sites.<br/>Rewrite for speech only:<br/>₹30 to 30 rupees, 02-12-2026 to 2 December 2026,<br/>phone numbers digit by digit, & to and"]
  K --> L{Voice installed<br/>for each language?}
  L -- none --> M[Show and announce:<br/>no voice for this language]
  L -- some --> N[Skip pieces with no voice,<br/>say which language was skipped]
  L -- all --> O
  N --> O[Speak piece by piece, highlight it,<br/>prefetch the next one]
  O --> Q{Button in the player}
  Q -- Back or Next --> R[Jump to the start of the<br/>sentence before or after]
  Q -- Pause --> S["Stop the voice and remember the piece.<br/>Resume says it again from its start"]
  Q -- Speed --> T["Next speed, heard at once:<br/>the sentence starts again"]
```

**Choosing the voice.** Browsers list voices in an arbitrary order, and the first English voice is often the worst one (on Windows, an American voice from 2012). The widget scores every installed voice:

| Factor                                                 | Score                                                    |
| ------------------------------------------------------ | -------------------------------------------------------- |
| Language doesn't match                                 | Never used                                               |
| Exact match with region, e.g. en-IN for en-IN          | +4                                                       |
| Name says Natural, Neural, Enhanced, Premium or Online | +3                                                       |
| Google voice                                           | +2                                                       |
| Browser's default voice                                | +0.5                                                     |
| Network voice, on the government preset                | −10 (used only if it's the only voice for that language) |

**Engines.** By default the widget uses the browser's own speech (`speechSynthesis`), which is free and mostly works offline. A site owner can instead run our small TTS proxy, which calls Google or Azure with the owner's own key; the widget never holds a key and never calls a vendor directly. On the government preset the proxy must be on the same domain as the site.

Code: `packages/features/src/read-aloud/` (`speaker.ts`, `text-map.ts`, `segment.ts`, `speech-text.ts`, `engines.ts`) `packages/features/src/modules/read-aloud.ts` for click-to-read, and `packages/ui/src/player.ts` for the player.

### Why we built it this way

**Evidence for reading support.** A meta-analysis by Wood and colleagues (Journal of Learning Disabilities, 2018) found text-to-speech tools had a small to moderate positive effect on reading comprehension for students with reading disabilities. Highlighting the current sentence while it's read gives people the same words through eyes and ears at once, which helps them keep their place and connect spoken and written forms.

**Sentence by sentence.** Chrome cuts off long utterances after about 15 seconds, so no piece is longer than 220 characters. Sentences are also the natural unit for highlighting and for "where was I?" after a pause.

**Why the language work matters so much.** Our first version read the whole page in one voice. On an Indian government site that meant an American English voice trying to read Hindi, which it can't do at all; it skips or mangles Devanagari. It also ran neighbouring boxes together, so "₹30" and "7 working days" reached the voice as "₹307 working days", and it read "Search", "Submit application" and "Full name" between sentences because they were buttons and labels. A user told us the voice "was not understandable", and they were right. Every step in the flow above fixes one of those problems:

- **Per-piece language** follows WCAG 3.1.2 Language of Parts: the right pronunciation rules for each part. A single stray Latin letter in Hindi (like "फ़ॉर्म A भरें") doesn't trigger a voice switch.
- **The letters have the last word,** because the page's own mark is often wrong. A page translated by the government's Bhashini plugin is still marked as English, and an English voice can't say Tamil.
- **Indian English voices** pronounce Indian names, places and numbers the way listeners expect.
- **Spoken forms** ("30 rupees", "2 December 2026") are what a person reading aloud would say. Only the spoken text changes; the highlight still matches the text on screen.
- **Skipping controls** keeps the reading to content. Clicking a button or label with click-to-read still reads it, because then the person asked for it.

**Never silent.** If something goes wrong (no voice, nothing selected, nothing to read, browser can't speak), a message appears above the status bar of the panel, or next to the accessibility button when the panel is closed, and is announced. Silence is the worst possible error for a sound feature.

**A player instead of two buttons in the panel.** The first version had Pause and Stop inside the panel, which covered the text being read. Somebody who missed a sentence had to start the page again. Now the controls are on the page, always in the same place, and Back repeats the last sentence. Chrome's reading mode works the same way.

**"Read selected text" keeps your selection.** A press on any button ends a selection in the browser, so for a long time this button found nothing to read. Now the widget remembers what was selected when the press on its button began, reads it, and selects it again when the panel closes. The panel changes nothing on the page, and that includes the selection.

**We don't use the browser's own pause.** On Android it ends the speech for good, and Chrome drops some voices after a few seconds of it. So Pause stops the voice and remembers where it was.

**Privacy.** Browser voices that run on the device keep the text on the device. Some voices (Google's in Chrome, Microsoft's "Online" voices in Edge) send the text to a server. On the government preset, on-device voices are always preferred, and a network voice is used only when no on-device voice exists for that language, so a Hindi page isn't left silent.

### UX and psychological review

- **One-tap actions come first** on the tab, because "read this to me" is why most people open it.
- **The player appears only while reading.** Dead buttons at other times would just be noise.
- **Its buttons never change places.** Pause becomes Resume in the same spot, and the focus stays on it.
- **The yellow highlight** uses the CSS Custom Highlight API, so the page's DOM isn't changed and the highlight can't break the layout.
- **Click-to-read shows what's clickable** with a dashed outline on hover, so people learn the feature by seeing it.
- **No ready-made set turns speech on.** Sound in a public office or on a bus can embarrass people, and on a screen reader user's machine it would talk over their own software.

### Limits

- Voice quality depends on what's installed on the device. On Windows, people should add the English (India) and Hindi voices in Settings, Time and language, Speech. We can't install voices for them.
- Letters tell the script, not always the language. Marathi that the website hasn't marked is read by a Hindi voice, and Assamese by a Bengali one.
- Few devices have voices for smaller languages such as Santali or Manipuri. The widget then says which voice is missing instead of staying silent.
- Text inside images isn't read.

### Standards

Supports 1.4.8 Visual Presentation (AAA) and follows 3.1.2 Language of Parts. Designed not to conflict with 1.4.2 Audio Control: it never plays by itself.

---

## Speaking speed

### What the user sees

Slow (0.75x), Normal, Fast (1.25x), Faster (1.5x).

### Who it helps

Slow helps people processing a second language, people with cognitive disabilities and older listeners. Fast and Faster help experienced listeners, including many people with dyslexia who use text-to-speech daily and find normal speed tedious.

### How it works

The chosen rate is passed with each sentence. When somebody changes it while the voice is speaking, in the panel or with the Speed button of the player, the sentence starts again in the new speed, so they hear at once what they chose.

### Why we built it this way

Listening speed varies hugely between people and with practice. Letting people control pace is a basic part of WCAG's timing principle (2.2.1 Timing Adjustable). Four named steps are easier to choose from than a slider, and the range matches what most voices handle without distortion.

### UX and psychological review

- **Heard at once.** People judge a speed by ear. The sentence starts again in the new speed, so there is no need to wait and guess.
- **Words instead of numbers.** "Slow" and "Fast" mean something to everybody, "0.75" doesn't. The player shows the number too, because there is no room for more.
- **In the player as well as in the panel,** because the wish for another speed comes while listening.

### Limits

Some voices sound unnatural when fast. That depends on the device.

### Standards

Supports the timing principle behind 2.2.1 Timing Adjustable (A).

---

## Video captions

### What the user sees

Normal, Large, Large yellow, Extra large. Captions on the page's videos get bigger, and appear on a dark background. Videos that have a captions track but aren't showing it get captions switched on.

### Who it helps

Deaf and hard of hearing people, people in noisy places or places they can't play sound, people watching in a second language, and people with auditory processing difficulties.

### How it works

```mermaid
flowchart TD
  A[Option chosen] --> B["Style ::cue: system font,<br/>white on 88% black"]
  B --> C{Size}
  C -- Large --> D[150%]
  C -- Large yellow --> E[150%, yellow text]
  C -- Extra large --> F[200%, solid black background]
  A --> G[For each video, including ones added later]
  G --> H{Has a captions or subtitles track,<br/>none showing?}
  H -- yes --> I[Show the first one]
  H -- no --> J[Leave it]
  K[Off] --> L[Restore every track<br/>to its previous mode]
```

Code: `packages/features/src/modules/captions.ts`.

### Why we built it this way

WCAG 1.2.2 requires captions for recorded video. Many sites provide caption files that are off by default, which is nearly the same as not having them for someone who doesn't know where the switch is. Gernsbacher's review "Video Captions Benefit Everyone" (2015) collects evidence that captions improve comprehension, attention and memory for a wide range of viewers, not only deaf viewers. Size and colour options follow what TV and streaming services offer: yellow on black is a long-standing broadcast caption convention. In a study with 216 people who use captions (2026, not yet reviewed), most changed the size and half changed the place.

### UX and psychological review

- **A good default.** People who need captions shouldn't have to find the switch in every single player. This one setting does it for all of them, on every page.
- **Sizes and a colour by name,** the ones people know from television.
- **The player's own menu stays in charge.** Captions switched off there stay off.

### Limits

- It works only with HTML5 `<video>` and real text tracks. Captions burned into the video, or players inside third-party iframes (YouTube, for example), can't be restyled from outside.
- It can't create captions for videos that have none.

### Standards

Supports 1.2.2 Captions (Prerecorded) (A) and 1.2.4 Captions (Live) (AA).

---

## Show captions below the video

### What the user sees

A switch. With it on, captions stand on a black strip under the video instead of on the picture. They have the size and colour chosen under Video captions, and grow with the text size. If the lower edge of the video is off the screen, they stand at the edge of the screen. In full screen, the video shows them itself, as always.

### Who it helps

People who watch with captions and lose what is behind them: faces, signs, maps, names of speakers, and above all a sign language interpreter in the corner of the picture. Also people who lip-read.

### How it works

```mermaid
flowchart TD
  A[On] --> B["Captions track on, but 'hidden':<br/>it runs, and the picture stays free"]
  B --> C[Show the current words<br/>in the widget's own layer,<br/>right under the video]
  C --> D{Lower edge of the video<br/>in view?}
  D -- yes --> E[Under the picture]
  D -- no --> F[At the lower edge of the screen]
  B --> G{Full screen or the small<br/>floating window?}
  G -- yes --> H[The video shows them itself]
  I[Captions switched off or another<br/>language chosen in the player's menu] --> J[We follow]
  K[Off] --> L[Every track exactly as it was]
```

The page itself isn't touched: nothing is put between the video and the text below it. Code: `packages/features/src/modules/captions.ts`. Both caption settings share one memory of how each track was, so they can be switched on and off in any order.

### Why we built it this way

In a [study with 216 people](https://arxiv.org/pdf/2609.11408) who use captions (2026, not yet reviewed), half moved them once they could. Most players on websites don't let them. We offer one other place instead of free moving: it solves the usual problem, a covered picture, with one press, and works without dragging, which many people can't do.

### UX and psychological review

- **Figure and ground.** Words on a moving picture compete with it. On a plain black strip they are easy to pick out.
- **Proximity.** Right under the picture, the way from the words to the faces is as short as it can be without covering anything.
- **The visitor's last word wins.** Somebody who switches captions off in the player's own menu means it. We don't switch them on again.
- **It never lies under our own button.** On phones the strip moves above it.

### Limits

- Like Video captions, it needs HTML5 `<video>` with a caption track. It can't reach into players of other websites, such as YouTube.
- While there are captions, the strip covers a line or two of the page below the video.
- It couldn't be tested in Safari: the test version for Windows doesn't play the film.

### Standards

Supports 1.2.2 Captions (Prerecorded) (A).

---

## Mute all sound on this page

### What the user sees

All audio and video on the page is muted, including anything that starts playing later.

### Who it helps

Screen reader users, above all (it's part of the Screen reader set): sound that plays by itself talks over their speech and can make the page impossible to use. Also people with sensory sensitivity, autism or migraine, and people in quiet places.

### How it works

```mermaid
flowchart LR
  A[On] --> B[Mute every audio and video,<br/>remember which ones we muted]
  A --> C[Watch for new media, media that starts playing,<br/>and sounds a script plays without<br/>putting a player on the page]
  C --> B
  D[Off] --> E[Unmute only what we muted]
```

Code: `packages/features/src/modules/sound.ts`.

### Why we built it this way

WCAG 1.4.2 Audio Control requires a way to stop or mute audio that plays automatically for more than three seconds. Many sites with background videos don't provide it. Unmuting only what we muted means a video the person had muted themselves stays muted.

**Sounds nobody can see.** Many sounds come from a script that never puts a player on the page: a chime, a chat message, an alarm. Our first version missed all of them, although the switch says "all sound". Now it catches them as they start.

### UX and psychological review

- **One switch instead of a hunt.** When something starts to play, people look for the source in panic, in an office or on a train. Here they don't have to find it.
- **It lasts.** The choice counts for the next pages too, so the same trouble doesn't come back with every click.
- **It gives back only what it took.** What was silent before stays silent.

### Limits

Sound made with the Web Audio API (common in games and some players) can't be reached from outside the page's own code.

### Standards

1.4.2 Audio Control (A).

---

## Show an alert when sound plays

### What the user sees

When audio or video starts playing, a message appears by the accessibility button saying what started and whether it's playing or muted, for example "Sound playing: Welcome message". It has a Close button.

### Who it helps

Deaf and hard of hearing people, who otherwise can't know a page has started making sound, possibly embarrassingly in a quiet office. Also anyone with their volume off who's missing spoken information.

### How it works

```mermaid
flowchart TD
  A["Any audio or video starts,<br/>on the page or played by a script"] --> S{Is there something to hear?}
  S -- "no: silent film, or muted by the page" --> N[Say nothing]
  S -- yes --> B[Read its name: aria-label,<br/>title, or file name]
  B --> C{Muted by our own<br/>'Mute all sound'?}
  C -- yes --> D["Sound muted: name"]
  C -- no --> E["Sound playing: name"]
  D --> F[Message by the button,<br/>shown and announced]
  E --> F
  F --> G{Pointer or focus on it?}
  G -- yes --> H[Stays]
  G -- no --> I[Leaves after 15 seconds,<br/>or when Close is pressed]
```

It hears of everything that starts playing, also media added later and sounds a script plays without a player on the page. Films without a sound track are left out, as far as the browser says that they have none. The message appears in the same place as the widget's other messages (for example read-aloud problems), so people learn one place to look.

Code: `packages/features/src/modules/sound.ts`.

### Why we built it this way

Operating systems have offered "flash the screen for alert sounds" for decades for the same reason. Naming the source helps people find and stop it, and saying "muted" tells people that their own setting silenced something.

An earlier version drew its own banner at the top of the screen. It disappeared after 6 seconds even while someone was reading it (against WCAG 2.2.1), and a Close button there would have sat inside the widget's `aria-hidden` overlay layer, where screen readers can't reach it. Using the widget's ordinary messages fixed both.

### UX and psychological review

- **Another sense for the same message.** What can't be heard has to be seen.
- **Quiet when there is nothing to hear.** The first version also announced silent films in the background. People learn to ignore a signal that is often wrong, and then miss the one that counts.
- **Time to read.** The message waits while somebody points at it, and closes when they say so.

### Limits

Sound from Web Audio or inside cross-origin iframes isn't detected.

### Standards

Supports 1.4.2 Audio Control; meets 2.2.1 Timing Adjustable for its own message.
