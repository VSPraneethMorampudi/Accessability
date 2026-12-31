# Evaluation and evidence

This page explains how we judged the features, how strong the evidence is for each one, what we've actually verified, and what we haven't. It ends with the plan for testing with disabled people in India, and the full list of references.

The short version: **every feature is grounded in standards, published research or established platform practice, and every feature is covered by automated tests. None has yet been tested with disabled users.** That last step matters more than anything on this page, and it's planned below.

## How we reviewed each feature

We looked at every feature through four lenses, the way a mixed team of a psychologist, a UX researcher, a UX designer and a UI designer would.

```mermaid
flowchart LR
  F[A feature] --> P["Psychology<br/>attention, memory, perception,<br/>emotion, stigma, trust"]
  F --> R["UX research<br/>who needs it, in what situation,<br/>what evidence exists"]
  F --> X["UX design<br/>discoverability, feedback,<br/>error recovery, control"]
  F --> U["UI design<br/>contrast, size, layout,<br/>labels, states"]
  P --> D{Keep, change, or drop?}
  R --> D
  X --> D
  U --> D
```

### The psychological questions

For each feature we asked:

1. **What does it ask of the person's attention and memory?** Every control a person has to understand uses up working memory (Sweller, 1988). Features should reduce load overall, not add it. That's why the first tab has only five settings, why rare options appear only when relevant (Filter strength), and why the player appears only while reading.
2. **Can the person tell what happened?** People who can't see the result of an action don't trust it, and may assume they broke something. Every change is visible on the page at once, counted in the status bar, and announced.
3. **Can they get back?** Fear of breaking something stops people from trying. Every change can be reversed exactly, Undo and Reset all are always in view, and the button can't be lost for good.
4. **Does it label them?** Being asked to identify with a disability to get help puts some people off, and many who'd benefit have no diagnosis. Settings name effects; ready-made sets name conditions but always with a plain description.
5. **Does it take control away from them?** Nothing starts by itself, nothing moves focus without a request, and the person's explicit choices (like panel language) always override the widget's guesses.
6. **Does it work against their own tools?** A widget must never compete with a screen reader, magnifier or the operating system's high-contrast mode. When the OS is in charge, the widget steps aside.

### The usability heuristics

We checked the panel against Nielsen's ten usability heuristics. The ones that shaped the design most:

| Heuristic                       | How it shows up                                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Visibility of system status     | The page as the preview, the number on the button and tabs, the status bar, announcements, the sentence highlight while reading |
| Match with the real world       | Labels say effects in everyday words; layout copies phone and OS settings                                                       |
| User control and freedom        | Undo step by step, Reset all, Undo after hiding the button, Back in the player                                                  |
| Consistency and standards       | Native buttons, radios and dialog; the same patterns as iOS, Android and Windows settings                                       |
| Error prevention                | Conflicting features switch each other off; filters that could blank the page wait for their SVG                                |
| Recognition over recall         | Pictures with words, options drawn with their effect, ready-made sets, search with everyday words                               |
| Help users recover from errors  | Every read-aloud failure explains itself and says what to do                                                                    |
| Aesthetic and minimalist design | Five settings first, the rest on tabs; only what was changed stands out                                                         |

### Walking through it as real people

We walked through the main tasks as several people we expect to use the widget. One example:

**Kamla, 68, retired teacher in a district town.** Reads Hindi comfortably and English slowly. Cataracts in one eye. Uses her grandson's old Android phone. Wants to check her pension application.

```mermaid
journey
  title Kamla checks her pension status on a state portal
  section Finding help
    Text is small and grey: 2: Kamla
    Notices the button in the corner: 3: Kamla
    Panel opens in Hindi because the page is in Hindi: 4: Kamla
  section Getting comfortable
    Taps Senior citizen, text grows, carousel stops: 5: Kamla
    Sees "5 settings on" and an Undo button: 4: Kamla
  section Reading
    Taps Read this page, hears a Hindi voice: 5: Kamla
    English service names read in Indian English: 4: Kamla
  section Next visit
    Page opens already large, no flash: 5: Kamla
```

Walkthroughs like this, together with feedback from people trying the demo sites while we built them, found real problems, for example: "Read this page" was silent when no voice was installed (now it explains), Hindi was sent to an English voice (now split by script), and hiding the button was permanent (now for this visit only).

## How strong is the evidence for each feature?

We rate the evidence honestly, because some features are much better supported than others.

- **Strong:** a WCAG requirement, or consistent findings from controlled studies.
- **Moderate:** some controlled evidence, or long-standing standard practice in operating systems.
- **Limited:** mainly user preference or expert practice; little controlled research.

| Feature                               | Evidence                              | Main basis                                                                                                    |
| ------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Make text bigger                      | Strong                                | WCAG 1.4.4; universal OS practice                                                                             |
| Space between lines                   | Strong                                | WCAG 1.4.12 and 1.4.8                                                                                         |
| Space between letters and words       | Strong                                | WCAG 1.4.12; Zorzi et al. 2012                                                                                |
| Shorter lines of text                 | Moderate                              | WCAG 1.4.8                                                                                                    |
| Easier-to-read font: Clear            | Moderate                              | Designed for low vision legibility (Braille Institute)                                                        |
| Easier-to-read font: OpenDyslexic     | Limited, and studies found no benefit | Offered for preference only (Rello & Baeza-Yates 2013; Wery & Diliberto 2017; Azzarello et al. 2026)          |
| Make text bolder                      | Limited to moderate                   | OS practice on iPhone and Android; no studies of our own kind of outline                                      |
| Text magnifier                        | Moderate                              | OS magnifier practice; WCAG 1.4.13 for its behaviour                                                          |
| Page colours: Dark, Light             | Strong                                | WCAG 1.4.3, 1.4.6; OS high-contrast modes                                                                     |
| Page colours: Peach                   | Moderate                              | One study with 341 people (Rello & Bigham 2017)                                                               |
| Colour strength                       | Moderate                              | Seizure guidance (WCAG 2.3.1 red flash); sensory sensitivity practice                                         |
| Colour-blind filter                   | Moderate                              | Machado et al. 2009; used in Android's colour correction; helps some, not all                                 |
| Underline all links                   | Strong                                | WCAG 1.4.1                                                                                                    |
| Box all headings                      | Moderate                              | Scanning behaviour research; WCAG 2.4.6                                                                       |
| Reader view                           | Moderate                              | Cognitive load theory; browser reader modes                                                                   |
| Reading guide                         | Limited to moderate                   | One online study with 177 readers (Niklaus et al. 2023); teaching practice                                    |
| Dim everything except what I point to | Limited to moderate                   | Cognitive load theory; little direct testing                                                                  |
| Stop moving content                   | Strong                                | WCAG 2.2.2, 2.3.3; vestibular guidance                                                                        |
| Hide images                           | Moderate                              | Seductive details research (Harp & Mayer 1998)                                                                |
| Read aloud                            | Moderate                              | Meta-analysis (Wood et al. 2018), small to moderate effect                                                    |
| Speaking speed                        | Moderate                              | WCAG timing principle; TTS user practice                                                                      |
| Video captions                        | Strong                                | WCAG 1.2.2; Gernsbacher 2015                                                                                  |
| Show captions below the video         | Moderate                              | One study with 216 people (2026, not yet reviewed)                                                            |
| Mute all sound                        | Strong                                | WCAG 1.4.2                                                                                                    |
| Sound alerts                          | Moderate                              | OS visual alert practice                                                                                      |
| Make buttons bigger                   | Moderate                              | WCAG 2.5.8, 2.5.5; Findlater et al. 2017; Chen et al. 2013. Both studies point to larger sizes than our 48 px |
| Bigger pointer                        | Moderate                              | OS pointer settings                                                                                           |
| Keyboard focus outline                | Strong                                | WCAG 2.4.7, 2.4.13                                                                                            |
| Page structure                        | Strong                                | WCAG 2.4.1; screen reader navigation research (WebAIM surveys)                                                |
| Skip link                             | Strong                                | WCAG 2.4.1                                                                                                    |
| Voice commands                        | Limited                               | Experimental; not yet tested with voice users                                                                 |
| Ready-made sets                       | Moderate                              | Choice overload, default effect, recognition over recall                                                      |

## What we have verified

| Check                                                                                                                                         | What it proves                                                                                                                           | Where                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 265 unit tests                                                                                                                                | Each module's logic: settings validation, contrast of every colour pair, colour matrices, sentence splitting, voice scoring, speech text | `packages/*/test`                                                                       |
| Exact undo for every module and level                                                                                                         | Turning anything off returns the page to exactly how it was                                                                              | `packages/features/test/undo.test.ts`                                                   |
| Host semantics unchanged                                                                                                                      | No feature adds or changes roles, names or ARIA on the site                                                                              | same test                                                                               |
| 127 browser tests, each in Chromium, Firefox, WebKit and on a phone profile (508 runs, a few skipped where an engine can't do what is tested) | Real behaviour: panel, keyboard, focus, every feature, the demo website                                                                  | `e2e/`                                                                                  |
| Every setting switched on alone and measured                                                                                                  | It does what its name says, on a page with difficult things in it, and leaves nothing behind                                             | `e2e/effects.spec.ts`                                                                   |
| Sliders of Bootstrap 4 and 5, Swiper, Slick, Owl and FlexSlider                                                                               | They stop, their buttons work, and they start again                                                                                      | By hand with the real scripts; the logic in `packages/features/test/real-pages.test.ts` |
| The copied folder on foreign pages                                                                                                            | One line is enough: old markup, old character sets, a page opened from a disk, a plain server                                            | `e2e/drop-in.spec.ts`                                                                   |
| axe-core accessibility scan                                                                                                                   | The panel itself has no detectable WCAG violations                                                                                       | `e2e/axe.spec.ts`                                                                       |
| Reflow at 320 px, targets at least 44 px                                                                                                      | WCAG 1.4.10 and 2.5.8 for the panel                                                                                                      | `e2e/widget.spec.ts`                                                                    |
| Accessibility tree review of the panel                                                                                                        | Names, roles, states and announcements read correctly                                                                                    | Manual, using Playwright's accessibility snapshot                                       |
| Colour filter numbers and pixels                                                                                                              | Correction makes typical red/green pairs more distinct; white stays white                                                                | Unit tests plus a manual colour-difference check                                        |
| Read-aloud trace with typical Windows voices                                                                                                  | Right voice per language, also on a page translated where it stands, no run-together text, no control labels                             | `e2e/features.spec.ts`                                                                  |
| Size budgets                                                                                                                                  | `accessibility.js` 5.75 KB, head loader 5.5 KB, `a11yw.js` 58 KB, npm entry 52 KB                                                        | `.size-limit.json`                                                                      |

## What we have not verified yet

- **No testing with disabled users.** This is the biggest gap. Our reasoning about what helps people is informed by research, but only the people themselves can confirm it.
- **No testing with real screen readers** (NVDA, JAWS, TalkBack, VoiceOver) by experienced users. We've checked the accessibility tree, which is necessary but not sufficient.
- **No real Safari, iPhone or Android phone.** The tests use Playwright's builds of Firefox and WebKit, which are close to the real browsers but not the same.
- **Read-aloud voices were simulated** in tests. Real voice quality depends on each device.
- **Captions below the video have not been seen in Safari.** The test version for Windows can't play the film.
- **Bhashini was imitated.** The tests change a page the way its public script does. The live service needs an approval for each website.
- **Voice commands** have not been tried by anyone who depends on voice control.

## Known gaps

Things we know should be improved:

1. **Do people understand the button now?** It says "Accessibility" and what it is for. That answers what a study of 2026 found, but nobody has tested our answer.
2. **The panel speaks only English and Hindi.**
3. **The Hindi wording** hasn't been checked by a native speaker yet.
4. **Not everything that moves can be stopped:** sliders a website wrote itself, drawings on a canvas, and animated pictures other than GIFs.
5. **No voice picker.** People can't choose a specific voice, only speed.
6. **On a phone, the button covers more at the top of a page,** because it also says what it is for. It gets small with the first scroll. On the demo it lies over a corner of the red warning until then.

What we plan to do about them is in [What should come next](gap-analysis.md#what-should-come-next).

Found in December 2026, when every feature was switched on alone and measured in four browsers, and fixed since: "Read selected text" never found the selection; "Mute all sound" missed sounds that scripts play; the sound alert announced silent films; Dark left white words on light gradients; Hindi sentences inside English pages got letter spacing; "Stop moving content" missed sliders and films that start later; buttons that stand in a line stayed small; voice typing did nothing in some fields, and voice commands stopped listening after a while. Each has a test now.

Fixed since this page was first written: read aloud, spacing and the reader view know all Indian scripts by their letters; the reading guide and dimming work on touch screens; the sound alert now stays while hovered or focused and can be closed; voice commands now say where the audio goes before they're turned on, and show their feedback on screen.

## Listening to people between studies

Formal studies happen once or twice a year. Between them, a website can collect feedback all the time. The option `feedbackUrl` (`data-feedback-url`) puts "Tell us how these options work for you" at the end of the Main tab and links to the site's own form.

What we recommend for that form:

- **One required question:** "How easy was this website to use?", with five answers from "Very difficult" to "Very easy". In words, not stars or faces: words read the same to everyone and are announced clearly by screen readers.
- **A few optional ones:** what people came to do and whether they managed it, what was hard, and whether they found and used the accessibility options.
- **No name.** Which settings somebody uses can reveal a disability. Only include them if the person agrees, after seeing exactly what would be sent.
- **Contact details only** from people who want to join future tests.

The widget itself sends nothing. The site handles the answers under its own privacy notice.

## Plan for testing with people

This is the research we recommend before calling any feature proven.

### Who

Around 5 to 8 participants per group is enough to find most usability problems in a qualitative study. We suggest these groups, recruited in at least one Hindi-speaking and one other region, through disability organisations and senior citizen groups, and paid for their time:

| Group                                                                 | Why                                                            |
| --------------------------------------------------------------------- | -------------------------------------------------------------- |
| Low vision (cataract, glaucoma, retinopathy)                          | Text size, page colours, magnifier, pointer                    |
| Blind screen reader users (NVDA, TalkBack)                            | Must confirm the widget never gets in the way                  |
| Dyslexia and other reading difficulties                               | Fonts, spacing, reading guide, read aloud                      |
| ADHD and attention difficulties                                       | Dimming, stop moving content, hide images                      |
| Older adults, including first-generation internet users               | Ready-made sets, discoverability, trust                        |
| Colour vision deficiency                                              | Filter types and strength                                      |
| Deaf and hard of hearing                                              | Captions, sound alerts                                         |
| Tremor and limited movement, including keyboard-only and switch users | Bigger buttons, pointer, focus ring, page structure, skip link |

### What they'd do

Realistic tasks on the demo website, Monsoon Watch, in their preferred language:

1. Find the accessibility options without being told where they are.
2. Make the page comfortable to read, however they choose.
3. Find out which warning Telghat has, and what people there should do.
4. Listen to the advice for heavy rain read aloud.
5. Sign up for warnings by SMS.
6. Undo everything.
7. Come back the next day and continue.

### What we'd measure

- **Task success** and **time on task** for each task.
- **Errors and recoveries:** did anyone get stuck with a page they couldn't read?
- **Reading speed and comprehension** with and without the features they chose (short passages, comprehension questions).
- **System Usability Scale (SUS)** after the session, translated and checked in Hindi.
- **Interviews:** what they expected, what surprised them, whether the names of the ready-made sets felt right or uncomfortable, whether they trust that nothing is sent anywhere.

### Ethics

Informed consent in plain language and the participant's own language, with accessible formats (audio, large print, sign language interpretation where needed); the right to stop at any time; sessions on participants' own devices where possible, because that's where the widget will be used; no recording of screens with personal data.

### What would change our minds

- If people with dyslexia read no better with the Dyslexia set than without, we'd simplify it.
- If screen reader users find any part of the widget in their way, that part changes, with no exceptions.
- If people don't find the button, its position and design change before anything else does.

## References

Standards and guidance

- W3C (2023). _Web Content Accessibility Guidelines (WCAG) 2.2._ https://www.w3.org/TR/WCAG22/
- W3C (2021). _Making Content Usable for People with Cognitive and Learning Disabilities._ https://www.w3.org/TR/coga-usable/
- Government of India (2023). _Guidelines for Indian Government Websites and Apps (GIGW) 3.0._
- Bureau of Indian Standards (2021). _IS 17802: Accessibility for the ICT Products and Services._
- Government of India (2016). _Rights of Persons with Disabilities Act._

Research

- Ávila-Muñoz, R., Alonso-González, D., & Arias-Astray, A. (2026). Visual design and accessibility settings: an exploratory study on their role in technology adoption among older adults. _Frontiers in Communication, 11_. https://doi.org/10.3389/fcomm.2026.1808537
- Azzarello et al. (2026). Does font improve reading in dyslexic children? Meta-analysis of dyslexia-friendly fonts and dyslexic children's reading performance. _Annals of Dyslexia_. https://doi.org/10.1007/s11881-026-00389-8
- Birch, J. (2012). Worldwide prevalence of red-green color deficiency. _Journal of the Optical Society of America A, 29_(3), 313–320.
- Chen, K. B., Savage, A. B., Chourasia, A. O., Wiegmann, D. A., & Sesto, M. E. (2013). Touch screen performance by individuals with and without motor control disabilities. _Applied Ergonomics, 44_(2), 297–302. https://pmc.ncbi.nlm.nih.gov/articles/PMC3572909
- Findlater, L., Moffatt, K., Froehlich, J. E., Malu, M., & Zhang, J. (2017). Comparing touchscreen and mouse input performance by people with and without upper body motor impairments. _Proceedings of CHI 2017_. https://faculty.washington.edu/leahkf/pubs/CHI2017-TouchscreenAccess.pdf
- Gernsbacher, M. A. (2015). Video captions benefit everyone. _Policy Insights from the Behavioral and Brain Sciences, 2_(1), 195–202.
- Harp, S. F., & Mayer, R. E. (1998). How seductive details do their damage: A theory of cognitive interest in science learning. _Journal of Educational Psychology, 90_(3), 414–434.
- Hick, W. E. (1952). On the rate of gain of information. _Quarterly Journal of Experimental Psychology, 4_(1), 11–26.
- Iyengar, S. S., & Lepper, M. R. (2000). When choice is demotivating: Can one desire too much of a good thing? _Journal of Personality and Social Psychology, 79_(6), 995–1006.
- Johnson, E. J., & Goldstein, D. (2003). Do defaults save lives? _Science, 302_(5649), 1338–1339.
- Kuster, S. M., van Weerdenburg, M., Gompel, M., & Bosman, A. M. T. (2018). Dyslexie font does not benefit reading in children with or without dyslexia. _Annals of Dyslexia, 68_(1), 25–42.
- Machado, G. M., Oliveira, M. M., & Fernandes, L. A. F. (2009). A physiologically-based model for simulation of color vision deficiency. _IEEE Transactions on Visualization and Computer Graphics, 15_(6), 1291–1298.
- Makati, T., Tigwell, G. W., & Shinohara, K. (2024). The promise and pitfalls of web accessibility overlays for blind and low vision users. _Proceedings of ASSETS '24_. https://doi.org/10.1145/3663548.3675650
- Nielsen, J. (1994). Enhancing the explanatory power of usability heuristics. _Proceedings of CHI '94_, 152–158.
- Niklaus, A., Cai, T., Bylinskii, Z., & Wallace, S. (2023). Digital reading rulers: Evaluating inclusively designed rulers for readers with dyslexia and without. _Proceedings of CHI 2023_. https://doi.org/10.1145/3544548.3581367
- Rello, L., & Baeza-Yates, R. (2013). Good fonts for dyslexia. _Proceedings of ASSETS '13_, Article 14.
- Rello, L., & Bigham, J. P. (2017). Good background colors for readers: A study of people with and without dyslexia. _Proceedings of ASSETS 2017_, 72–80. https://doi.org/10.1145/3132525.3132546
- Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. _Cognitive Science, 12_(2), 257–285.
- Wery, J. J., & Diliberto, J. A. (2017). The effect of a specialized dyslexia font, OpenDyslexic, on reading rate and accuracy. _Annals of Dyslexia, 67_(2), 114–127.
- Wood, S. G., Moxley, J. H., Tighe, E. L., & Wagner, R. K. (2018). Does use of text-to-speech and related read-aloud tools improve reading comprehension for students with reading disabilities? A meta-analysis. _Journal of Learning Disabilities, 51_(1), 73–84.
- Zorzi, M., Barbiero, C., Facoetti, A., Lonciari, I., Carrozzi, M., Montico, M., Bravar, L., George, F., Pech-Georgel, C., & Ziegler, J. C. (2012). Extra-large letter spacing improves reading in dyslexia. _Proceedings of the National Academy of Sciences, 109_(28), 11455–11459.
- American Academy of Pediatrics, Section on Ophthalmology; Council on Children with Disabilities; American Academy of Ophthalmology; American Association for Pediatric Ophthalmology and Strabismus; American Association of Certified Orthoptists (2009, reaffirmed 2011). Learning disabilities, dyslexia, and vision. _Pediatrics, 124_(2), 837–844.

Practice and community sources

- Braille Institute (2019). _Atkinson Hyperlegible typeface._ https://www.brailleinstitute.org/freefont/
- Overlay Fact Sheet. https://overlayfactsheet.com/
- WebAIM. _Screen Reader User Survey_ (series). https://webaim.org/projects/
- Vestibular Disorders Association. Guidance on screen motion sensitivity. https://vestibular.org/
