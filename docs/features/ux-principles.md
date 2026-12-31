# The UI and UX principles behind the features

This page answers two questions for every feature: why is it made this way, and which design principle is behind it? It is the overview. Each feature's own page has the full story: who it helps, how it works, the research and the limits.

The principles are not ours. They come from Jakob Nielsen's ten usability heuristics, Don Norman's work on everyday things, Gestalt psychology, a few well-tested laws of human performance, and the W3C's guidance for people with cognitive and learning disabilities ([COGA](https://www.w3.org/TR/coga-usable/)). What is ours is where they led, and what we did when two of them pulled in different directions.

## Ten principles, and what each one decided

### 1. Show the effect where people look (direct manipulation, visibility of system status)

People trust a control when they see what it does. So **the page itself is the preview**: every setting changes it at once, and the panel neither dims the page nor covers more of it than it must. Choices are drawn with their effect: text sizes at their size, page colours as small pages, fonts in the font.

Decided by this: no "Apply" button, no dimmed background, a sheet over two thirds of a phone screen instead of all of it.

### 2. Make every step safe to try (user control and freedom, error recovery)

Fear of breaking something keeps people from trying, most of all people who are new to computers. So there is **Undo for one step and Reset all for everything**, always in view. Turning a setting off puts the page back exactly as it was, and a test proves it for every setting.

Decided by this: hiding the button is for one visit. "Don't show it again" comes second, and only where something else still opens the panel.

### 3. Use people's words, not ours (match between system and the real world)

"Make text bigger", not "font scaling". "Page colours", not "contrast". Labels say what happens, never what somebody has. The button says "Accessibility", because that is the word on phones, computers and government websites, and adds "bigger text, colours, read aloud", because many people don't know what the word leads to.

### 4. Recognise, don't remember (recognition over recall)

Every tab has a picture and a word. The search knows everyday words such as "zoom" or "subtitles". The badge on the button says how many settings are on, because after a few days people forget, and then think that the website is broken.

### 5. Few choices first, the rest one step away (Hick's law, progressive disclosure)

The more there is to choose from, the longer a choice takes. The Main tab holds the handful of settings most people come for. Rare options appear only when they mean something: the strength of a colour filter while one is on, the player while something is read, "Change page language" on pages that have such a switch.

### 6. Big and near is easy to hit (Fitts's law)

Time and errors grow as a target gets smaller or further away. Everything in the panel is at least 44 px high (WCAG 2.5.8 asks for 24). The button sits in a corner, where a thumb rests on a phone, and can be moved to the other side.

### 7. One meaning for one signal (consistency, the isolation effect)

One thing that looks different from everything around it is what people notice and remember. **Yellow means "you changed this", and nothing else is yellow.** It never stands alone: a word, a number or a frame says the same (WCAG 1.4.1).

### 8. What belongs together stands together (Gestalt: proximity, similarity, figure and ground)

Settings are grouped by what people want to do: text, colour, reading, sound, controls. The reading aids work by figure and ground: the line, the clear window and the dimmed page all lift one piece of text out of the rest.

### 9. Ask little of attention and memory (cognitive load)

Working memory is small, and smaller when somebody is tired, ill or stressed. So one tab shows one topic, messages are one or two sentences, and nothing opens, plays or speaks by itself.

### 10. The person decides, always (autonomy, respect)

The widget gives people their own presentation. It doesn't guess at a disability, doesn't detect screen readers, never turns speech on in a ready-made set, and steps aside when the computer's own high contrast colours are on. A film that the visitor starts plays, also with "Stop moving content" on.

## When principles pull in different directions

| The conflict                                                                        | What we chose                                                                                                                                                          |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A button that explains itself is big. A button that doesn't get in the way is small | It explains itself at the top of the page, and gets small as soon as somebody reads on, opens the panel or has a setting on. Icon and word never move while it changes |
| "Let me hide this for good" against "never strand somebody who needs it"            | For good is possible only where a link or a keyboard shortcut still opens the panel. On a page without one, the button comes back                                      |
| Hide what moves against "a film I start should play"                                | A press on the page counts as a wish. What starts by itself is stopped                                                                                                 |
| Every background in one colour (easy to read) against "don't take away content"     | Pictures behind words go. Pictures without words on them stay: they are icons and logos                                                                                |
| Bold text that is easy to see against a page that stays the same                    | A thin outline instead of a heavier font. Letters get darker, and no line breaks in another place                                                                      |
| Captions below the picture against "I chose something in the player"                | The player's own menu wins. Off in there means off                                                                                                                     |

## Every feature: the reason and the principle

| Feature                                                                         | Why it is made like that                                                                      | Principle behind it                               |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| **The button**                                                                  |                                                                                               |                                                   |
| [Picture and word](panel.md#the-button)                                         | Nobody has to know what a picture of a person means, and voice control has a word to say      | Recognition over recall; WCAG 2.5.3               |
| [What it is for, on the button](panel.md#the-button)                            | Older people didn't know what "accessibility" leads to. Shown at the top of the page only     | Match with the real world; progressive disclosure |
| [Number of settings on](panel.md#the-button)                                    | People forget what they changed and blame the website                                         | Visibility of system status                       |
| [Other side of the screen](panel.md#the-button)                                 | Chat buttons sit in the same corner, and hands differ                                         | Fitts's law; user control                         |
| [Hide, and hide for good](panel.md#hiding-the-button)                           | Floating things distract some people. Losing the settings would be worse                      | User control; error prevention                    |
| **The panel**                                                                   |                                                                                               |                                                   |
| [Beside the page, page bright](panel.md#two-ideas-behind-the-design)            | The page shows what a setting does                                                            | Direct manipulation                               |
| [Tabs](panel.md#the-layout)                                                     | Six words show at a glance what there is, and nothing moves under the pointer                 | Hick's law; proximity                             |
| [Search](panel.md#finding-a-setting)                                            | People come with their own words                                                              | Recognition over recall                           |
| [Undo and Reset all](panel.md#the-status-bar-undo-and-reset-all)                | Trying must be safe                                                                           | User control and freedom                          |
| [Follows the visitor's settings](panel.md#it-follows-the-visitors-own-settings) | Nobody who needs large text should open a panel with small text                               | Consistency                                       |
| [Change page language](panel.md#language)                                       | The website's own switch is often hard to find. We lead to it instead of adding a second one  | Consistency; one place for one thing              |
| [Ready-made sets](profiles.md)                                                  | One tap instead of ten decisions                                                              | Hick's law; good defaults                         |
| **Text**                                                                        |                                                                                               |                                                   |
| [Make text bigger](text.md#make-text-bigger)                                    | Five steps drawn at their size, and the page is measured so that it works on old websites too | Direct manipulation; recognition                  |
| [Make text bolder](text.md#make-text-bolder)                                    | Darker letters without moving a single line, so nobody loses their place                      | Stable layout; figure and ground                  |
| [Space between lines](text.md#space-between-lines)                              | The eye finds the next line                                                                   | Gestalt: proximity                                |
| [Space between letters and words](text.md#space-between-letters-and-words)      | Crowded letters get in each other's way. Joined scripts get space between words only          | Gestalt: proximity; respect for the script        |
| [Shorter lines](text.md#shorter-lines-of-text)                                  | The way back to the start of the next line gets short                                         | Lower cognitive load                              |
| [Easier-to-read font](text.md#easier-to-read-font)                              | Shown in the font itself, and honest about OpenDyslexic                                       | Recognition; honesty                              |
| [Text shown larger](text.md#show-text-larger-when-i-point-to-it)                | Detail on demand, while the page keeps its layout. Escape puts it away                        | Focus and context; user control                   |
| **Colour**                                                                      |                                                                                               |                                                   |
| [Page colours](colour.md#page-colours)                                          | Small pages to choose from, because colours are judged by seeing                              | Direct manipulation                               |
| [Colour strength](colour.md#colour-strength)                                    | "Calm", not "reduced saturation"                                                              | Match with the real world                         |
| [Colour-blind filter](colour.md#colour-blind-filter-and-filter-strength)        | Strength is asked only while a filter is on                                                   | Progressive disclosure                            |
| [Underline all links](colour.md#underline-all-links)                            | An underline is the sign for a link that everybody knows                                      | Signifiers; never colour alone                    |
| [Box all headings](colour.md#box-all-headings)                                  | People scan. Headings are the steps they scan by                                              | Figure and ground                                 |
| **Reading**                                                                     |                                                                                               |                                                   |
| [Reader view](reading.md#reader-view)                                           | Takes away what isn't the text                                                                | Signal over noise                                 |
| [Reading guide](reading.md#reading-guide)                                       | A card under the line, as people do on paper                                                  | Match with the real world; figure and ground      |
| [Dim everything else](reading.md#dim-everything-except-what-i-point-to)         | One thing to look at                                                                          | Figure and ground                                 |
| [Stop moving content](reading.md#stop-moving-content)                           | Movement at the edge of the eye takes attention whether we want it or not                     | Cognitive load; user control                      |
| [Hide images](reading.md#hide-images)                                           | Words take the place of pictures, so nothing goes missing unnoticed                           | Visibility of system status                       |
| **Sound**                                                                       |                                                                                               |                                                   |
| [Read aloud](sound.md#read-aloud)                                               | The player stays in one place, and a mistake is one press on Back away                        | Consistency; error recovery                       |
| [Speaking speed](sound.md#speaking-speed)                                       | A new speed is heard at once                                                                  | Direct manipulation                               |
| [Video captions](sound.md#video-captions)                                       | Switched on for people who don't know where that is                                           | Good defaults                                     |
| [Show captions below the video](sound.md#show-captions-below-the-video)         | Words and faces no longer compete for the same place                                          | Gestalt: figure and ground; proximity             |
| [Mute all sound](sound.md#mute-all-sound-on-this-page)                          | One switch for everything, instead of hunting for the source                                  | User control                                      |
| [Alert when sound plays](sound.md#show-an-alert-when-sound-plays)               | What can't be heard has to be seen, and only when there is something to hear                  | Visibility of system status                       |
| **Controls**                                                                    |                                                                                               |                                                   |
| [Page structure](navigation.md#page-structure)                                  | A table of contents for a page that has none                                                  | Recognition; shortcuts for experts                |
| [Make buttons bigger](navigation.md#make-buttons-bigger)                        | Bigger targets are missed less often                                                          | Fitts's law                                       |
| [Bigger pointer](navigation.md#bigger-pointer)                                  | Two colours, because websites are light or dark                                               | Visibility                                        |
| [Keyboard focus](navigation.md#make-the-keyboard-focus-easier-to-see)           | "You are here" for people who don't use a mouse                                               | Visibility of system status                       |
| [Skip link](navigation.md#skip-to-main-content)                                 | Saves thirty presses on Tab. Only added where it is missing                                   | Efficiency of use                                 |
| [Voice commands](navigation.md#voice-commands-experimental)                     | People say what they see, and see what was heard                                              | Match with the real world; feedback               |

## How to use this page for a new feature

Before building, answer four questions in the feature's page:

1. **Who is stuck today, and where?** A situation, not a diagnosis.
2. **What will they see the moment they switch it on?** If the answer is "nothing yet", show or say something.
3. **How do they get back?** If undoing isn't exact, it isn't finished.
4. **What does it take away?** Every aid costs something: space, looks, a familiar shape. Write it down under Limits.

## Where the principles come from

- Nielsen, J. (1994). [10 usability heuristics for user interface design](https://www.nngroup.com/articles/ten-usability-heuristics/).
- Norman, D. (2013). _The Design of Everyday Things_, revised edition. Signifiers, feedback, mapping.
- Shneiderman, B. (1983). Direct manipulation: a step beyond programming languages. _Computer, 16_(8), 57–69.
- Fitts, P. M. (1954). The information capacity of the human motor system in controlling the amplitude of movement. _Journal of Experimental Psychology, 47_(6), 381–391.
- Hick, W. E. (1952). On the rate of gain of information. _Quarterly Journal of Experimental Psychology, 4_(1), 11–26.
- Sweller, J. (1988). Cognitive load during problem solving. _Cognitive Science, 12_(2), 257–285.
- Wertheimer, M. (1923). Untersuchungen zur Lehre von der Gestalt II. _Psychologische Forschung, 4_, 301–350. Proximity and similarity.
- Von Restorff, H. (1933). Über die Wirkung von Bereichsbildungen im Spurenfeld. _Psychologische Forschung, 18_, 299–342. The isolation effect.
- W3C (2021). [Making content usable for people with cognitive and learning disabilities](https://www.w3.org/TR/coga-usable/).

A principle is a good reason to try something, not proof that it works for the people it is meant for. None of these features has been tested with disabled people yet. The [plan for that](evaluation.md#plan-for-testing-with-people) is ready.
