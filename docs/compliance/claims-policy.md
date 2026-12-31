# Claims policy

This page says what we, and anyone selling or deploying the widget, may and may not say about it. It applies to code comments, documentation, the panel's own text, sales material, tender responses, accessibility statements and conversations with customers.

## Why we need this

Accessibility overlays have a bad reputation, and they earned it. Some vendors promised that one line of script would make a website "fully compliant" with WCAG or the ADA. It didn't, sites that relied on that promise were sued, and disabled people were left with pages that were no more usable than before. Hundreds of accessibility practitioners and disabled users have signed the [Overlay Fact Sheet](https://overlayfactsheet.com/) asking vendors to stop.

Our widget is useful, but only for what it actually does: it lets each visitor adjust how a page looks and sounds for them. If we overstate that, we hurt the people we're building for and we put our customers at legal risk.

## What the widget is

A user-preference layer on top of an accessible site. It gives visitors controls they might otherwise need to find in their operating system or browser, in one place, in English and Hindi.

## What the widget is not

It is not a way to make a site compliant. It cannot:

- add or fix alt text, labels, headings or ARIA (it never changes the site's semantics: see [ADR-003](../architecture/decisions.md#adr-003-presentation-only-no-auto-fix))
- fix forms, error messages or keyboard traps
- create captions or transcripts (it can only switch on and restyle captions the site already provides)
- fix PDFs or other documents
- make a site meet the target size criteria ("Make buttons bigger" works only for visitors who turn it on, and leaves out links in sentences)
- stop flashing content inside videos or canvas drawings

## Words to use and words to avoid

| Don't say                                                               | Say instead                                                                                                                                        |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Makes your site WCAG / GIGW / ADA compliant"                           | "Gives visitors extra display, reading and sound controls"                                                                                         |
| "Fixes accessibility issues automatically"                              | "Lets each visitor adjust the page to suit them"                                                                                                   |
| "AI-powered accessibility remediation"                                  | (Don't describe it as remediation at all)                                                                                                          |
| "Screen reader mode" or "makes the site work with screen readers"       | "Silences autoplaying sound and stops moving content, so they don't interfere with a screen reader"                                                |
| "Dyslexia font improves reading"                                        | "Offers OpenDyslexic for people who prefer it" (studies haven't found it improves reading; see [text.md](../features/text.md#easier-to-read-font)) |
| "Corrects colour blindness"                                             | "A colour filter that helps many colour-blind people tell some colours apart"                                                                      |
| "Accessible" (about a customer's site, because the widget is installed) | Nothing. Whether a site is accessible depends on how it was built and tested                                                                       |

You may say the widget's **own panel** is designed and tested to WCAG 2.2 AA, because that is what our automated tests check. Until the manual assistive-technology passes in the [release checklist](../qa/release-checklist.md) have been done, say "designed to" and "tested with automated tools", not "certified" or "fully tested".

## In accessibility statements

A site's accessibility statement must describe the site's own conformance, based on the site's own testing. It may mention the widget as an extra, for example:

> This site also offers accessibility options (the button at the bottom right) that let you change text size, colours, spacing and more, and have pages read aloud. These are in addition to the site's own accessibility, not a replacement for it.

It must not list the widget as the reason the site conforms.

## Who checks

Every pull request that changes user-facing text, documentation or marketing copy is reviewed against this page (see [CONTRIBUTING.md](../../CONTRIBUTING.md), rule 6). If you're not sure whether a sentence is a claim, treat it as one and ask.
