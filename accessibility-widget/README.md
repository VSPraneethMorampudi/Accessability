# Accessibility button for your website

This folder is ready to use. You don't need to install or build anything.

## Put it on your website

1. Copy this whole folder, `accessibility-widget`, into the main folder of your website. That is the folder with the home page in it.
2. Paste this line just before `</head>`:

   ```html
   <script src="/accessibility-widget/accessibility.js"></script>
   ```

   Most websites have one header file that every page uses. Paste it there once and it works on every page.

3. Open your website. The button is in the bottom right corner.

If your website sits in a folder of its own, for example `example.in/office/`, begin the address with that folder: `/office/accessibility-widget/accessibility.js`.

## Where to find the header file

| Your website          | Where the line goes                                                                             | Where the folder goes                 |
| --------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------- |
| Plain HTML pages      | Every `.html` file                                                                              | Next to `index.html`                  |
| PHP                   | The shared header, often `header.php` or `includes/header.php`                                  | Next to `index.php`                   |
| WordPress             | Your theme's `header.php`, or a plugin that adds code to the header (it survives theme updates) | Next to `wp-content`                  |
| Drupal                | Your theme's `html.html.twig`                                                                   | Next to `index.php`                   |
| Joomla                | `templates/<your template>/index.php`                                                           | Next to `index.php`                   |
| ASP.NET               | `Site.Master`, `_Layout.cshtml`                                                                 | Next to `web.config`, or in `wwwroot` |
| Java                  | The shared header, often `header.jsp`                                                           | The web root, often `webapp`          |
| React, Vue or Angular | `index.html` of the project                                                                     | `public`                              |

## Fit it to your website

Everything here is optional. Add what you need inside the line, before the `>`:

| What you want                                                                                                                                   | What to add                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Button in the bottom left corner                                                                                                                | `data-side="left"`                         |
| Button in your own colour. White letters must be easy to read on it                                                                             | `data-accent="#7a1fa2"`                    |
| Button higher up, for example above a chat button                                                                                               | `data-bottom="96"`                         |
| A link to your accessibility statement in the panel                                                                                             | `data-statement-url="/accessibility"`      |
| A link for reporting problems                                                                                                                   | `data-report-url="mailto:help@example.in"` |
| Government website: the panel opens in Hindi on pages that don't say their language, no analytics, no voice commands                            | `data-preset="gov"`                        |
| "Change page language" in the panel, leading to the language switch your website has. Name it by its id or class. Bhashini's is found by itself | `data-translate="#language"`               |
| Some settings left out                                                                                                                          | `data-disable="textMagnifier,soundAlerts"` |
| Parts of a page that keep their own colours, such as maps                                                                                       | `data-exclude=".map,.chart"`               |

Example:

```html
<script
  src="/accessibility-widget/accessibility.js"
  data-side="left"
  data-statement-url="/accessibility"
></script>
```

To open the panel from a link or button of your own, for example in the footer, give it `data-a11yw-open`:

```html
<button data-a11yw-open>Accessibility options</button>
```

We recommend one in the footer. Then visitors who don't want the button can hide it for good, and still get back to their settings, also on a phone.

## If the button doesn't appear

1. Open `/accessibility-widget/accessibility.js` on your website in the browser. You should see a page full of code. If you see "Not found", the folder is in another place than the line says.
2. Right-click one of your pages, choose "View page source" and search for `accessibility.js`. If it isn't there, the line is in a file this page doesn't use, or the website still shows a stored copy. Clear the website's cache and try again.
3. If your website sends a Content-Security-Policy header, it has to allow your own files: `script-src 'self'; font-src 'self'; img-src 'self' data:`. Nothing else is needed.

## Update or remove it

- **Update:** replace this folder with the new one. The line stays as it is.
- **Remove:** delete the line, then this folder. Nothing else on your website was changed.

## Good to know

- **It is not a repair.** The button gives visitors their own text size, colours, reading help and sound settings. It can't add missing labels or make a form work with the keyboard. Those things have to be right in the website itself, and the button doesn't make a website meet WCAG, GIGW or any law.
- **Languages.** English and Hindi. The panel starts in the language of the page, which it reads from `<html lang="hi">`, and visitors can switch.
- **Privacy.** There are no cookies and no accounts. Choices stay in the visitor's browser. "Read aloud" uses the voices of the browser, and a few of those send the text to Google or Microsoft to be spoken.
- **How it works, and why.** Open `how-it-works.html` in this folder: the architecture, the reason for every feature, and the research behind it. Visitors reach it from the panel, under Main. If you don't want that, add `data-about-url="false"` to the line.
- **What's in here.** `accessibility.js` is the only file you link to. It loads `a11yw.js` once the page is ready, and the two typefaces in `fonts` when somebody needs them.
- **Licences.** Free for any use, also commercial. See `LICENSES.txt`.
