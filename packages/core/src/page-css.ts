import { JOINED } from './script';

/**
 * The one stylesheet the widget adds to the host page. Every rule is keyed off a class on <html>,
 * so removing the class undoes the effect. The widget's own UI is in a shadow root and every rule
 * skips #a11yw-host, so these rules can never restyle the panel.
 *
 * `!important` is used only where host styles would otherwise win (spacing, colours, fonts):
 * a user preference has to beat author CSS for the control to work at all.
 */

const W = ':not(#a11yw-host)';
const ICONS =
  ':not(i,[class*="icon"],[class^="fa"],[class*=" fa-"],.material-icons,.material-symbols-outlined,[aria-hidden="true"],code,pre,kbd,samp)';
/** Text spacing: level, between words, between letters (WCAG 1.4.12 values at the top step). */
const SPACING = [
  [1, '.08em', '.04em'],
  [2, '.12em', '.08em'],
  [3, '.16em', '.12em'],
] as const;

const cursorSvg = (fill: string, stroke: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24'%3E%3Cpath d='M4 2l15 11-6.5 1.2 3.8 7.3-2.7 1.4-3.8-7.4L4 20z' fill='%23${fill}' stroke='%23${stroke}' stroke-width='1.4' stroke-linejoin='round'/%3E%3C/svg%3E") 8 4, auto`;

/**
 * Page colours: name, page, text, borders, links and focus ring, hint text. Every box on the page takes
 * the page colour, so nothing is lost on a dark card or a tinted panel.
 */
const SCHEMES = [
  ['dark', '#000', '#fff', '#fff', '#ffeb3b', '#d0d0d0'],
  ['light', '#fff', '#000', '#000', '#0000cc', '#595959'],
  ['peach', '#edd1b0', '#000', '#4a3420', '#0000aa', '#3d3d3d'],
] as const;

export interface PageCssOptions {
  /** Folder URL ending in '/'. Validated by resolveConfig (no quotes, parens or backslashes). */
  fontBase: string;
  /** Validated selector list. */
  exclude?: string;
}

export function buildPageCss({ fontBase, exclude }: PageCssOptions): string {
  const X = exclude ? `:not(${exclude}):not(:is(${exclude}) *)` : '';
  const filtered =
    'html:is(.a11yw-contrast-invert,.a11yw-sat-low,.a11yw-sat-high,.a11yw-sat-mono,.a11yw-cvd-protanopia,.a11yw-cvd-deuteranopia,.a11yw-cvd-tritanopia)';
  const all = `body *${W}`;

  return [
    // Text size: root font-size for rem/em sites, zoom fallback for px sites.
    `html.a11yw-text{font-size:calc(var(--a11yw-base-fs,16px) * var(--a11yw-scale,1))!important}`,
    `html.a11yw-text-125{--a11yw-scale:1.25}html.a11yw-text-150{--a11yw-scale:1.5}html.a11yw-text-175{--a11yw-scale:1.75}html.a11yw-text-200{--a11yw-scale:2}`,
    `html.a11yw-zoom body>${W}{zoom:var(--a11yw-scale,1)}`,
    // Reflow (WCAG 1.4.10): bigger or wider text must not push the page sideways. Long words
    // wrap only where they would otherwise overflow; normal text is unchanged.
    `html:is(.a11yw-text,.a11yw-zoom,.a11yw-ts-1,.a11yw-ts-2,.a11yw-ts-3,.a11yw-font-readable,.a11yw-font-dyslexia) ${all}{overflow-wrap:break-word!important}`,

    // Line height and text spacing. Letters that join get space between words only: known by their
    // language, or by .a11yw-joined on pages that are marked with the wrong one.
    `html.a11yw-lh-15 ${all}{line-height:1.5!important}`,
    `html.a11yw-lh-18 ${all}{line-height:1.8!important}`,
    `html.a11yw-lh-2 ${all}{line-height:2!important}`,
    ...SPACING.map(
      ([n, word, letter]) =>
        `html.a11yw-ts-${n} ${all}{word-spacing:${word}!important}html.a11yw-ts-${n}:not(.a11yw-joined) ${all}{letter-spacing:${letter}!important}`,
    ),
    // Said out loud, because letter spacing is inherited from the English around a Hindi sentence.
    `html:is(.a11yw-ts-1,.a11yw-ts-2,.a11yw-ts-3) ${all}:is(${JOINED}){letter-spacing:normal!important}`,
    `html.a11yw-ts-3 body p${W}{margin-bottom:2em!important}`,

    // Fonts: self-hosted, never fetched from a third party.
    `@font-face{font-family:"A11yW Atkinson";src:url("${fontBase}atkinson-hyperlegible-latin-400-normal.woff2") format("woff2");font-weight:400;font-display:swap}`,
    `@font-face{font-family:"A11yW Atkinson";src:url("${fontBase}atkinson-hyperlegible-latin-700-normal.woff2") format("woff2");font-weight:700;font-display:swap}`,
    `@font-face{font-family:"A11yW OpenDyslexic";src:url("${fontBase}opendyslexic-latin-400-normal.woff2") format("woff2");font-weight:400;font-display:swap}`,
    `html.a11yw-font-readable ${all}${ICONS}{font-family:"A11yW Atkinson","Atkinson Hyperlegible",Verdana,Tahoma,"Noto Sans","Noto Sans Devanagari","Nirmala UI",sans-serif!important}`,
    `html.a11yw-font-dyslexia ${all}${ICONS}{font-family:"A11yW OpenDyslexic",OpenDyslexic,"Comic Sans MS",Verdana,"Noto Sans Devanagari","Nirmala UI",sans-serif!important}`,

    // Bolder: a thin outline, less of it on large text. Real font weights would move every line, need
    // another font file, and make headings thinner that are heavier than the weight asked for.
    `html.a11yw-bold ${all}{-webkit-text-stroke:min(.04em,.035rem)!important}`,

    // Lines short enough to follow back to the start, lined up at the start edge (WCAG 1.4.8).
    `html.a11yw-short-lines body :is(p,li,dd,blockquote,figcaption)${W}{max-width:65ch!important;text-align:start!important}`,

    // Page colours. In forced-colors mode the OS owns colours; these are overridden by the system anyway.
    ...SCHEMES.flatMap(([name, bg, fg, line, link, hint]) => {
      const on = `html.a11yw-contrast-${name}`;
      return [
        `${on},${on} body{background:${bg}!important;color:${fg}!important}`,
        `${on} ${all}${X}{background-color:${bg}!important;color:${fg}!important;border-color:${line}!important;text-shadow:none!important}`,
        // A light card can be a gradient or a photo: behind words it goes. Where there are no words it
        // is the content: an icon, a logo, the arrow of a list.
        `${on} ${all}${X}:not(:empty,select,[class*="icon"],[class*="logo"],[role="img"]){background-image:none!important}`,
        `${on} body :is(a,a *)${W}${X}{color:${link}!important}`,
        `${on} body ::placeholder{color:${hint}!important}`,
        `${on} :focus-visible{outline:3px solid ${link}!important;outline-offset:2px!important}`,
      ];
    }),

    // Invert + saturation share one filter so they combine instead of overwriting each other.
    `html.a11yw-contrast-invert{--a11yw-f-inv:invert(1) hue-rotate(180deg)}`,
    `html.a11yw-contrast-invert,html.a11yw-contrast-invert body{background-color:var(--a11yw-inv-bg,#000)!important}`,
    `html.a11yw-contrast-invert body :is(img,video,canvas,iframe,embed,object,[style*="background-image"])${W}${exclude ? `:not(:is(${exclude}) *)` : ''}{filter:invert(1) hue-rotate(180deg)!important}`,
    exclude
      ? `html.a11yw-contrast-invert body :is(${exclude}){filter:invert(1) hue-rotate(180deg)!important}`
      : '',
    `html.a11yw-sat-low{--a11yw-f-sat:saturate(.5)}html.a11yw-sat-high{--a11yw-f-sat:saturate(2)}html.a11yw-sat-mono{--a11yw-f-sat:grayscale(1)}`,
    // Colour-vision filters point at SVG <filter>s the colour-filter module adds to the page.
    // Gated on that SVG existing: a filter url() to a missing element can blank the page before the widget loads.
    ['protanopia', 'deuteranopia', 'tritanopia']
      .map(
        (c) =>
          `html.a11yw-cvd-${c}:has([data-a11yw="filters"]){--a11yw-f-cvd:url(#a11yw-${c})}html.a11yw-cvd-${c}.a11yw-cvd-mild:has([data-a11yw="filters"]){--a11yw-f-cvd:url(#a11yw-${c}-mild)}`,
      )
      .join(''),
    `${filtered} body>${W}{filter:var(--a11yw-f-inv,) var(--a11yw-f-sat,) var(--a11yw-f-cvd,)!important}`,
    `@media (forced-colors:active){${filtered} body>${W}{filter:none!important}}`,

    // Public CSS variables a site can use in its own styles (also see the data-a11y-* attributes).
    `html{--a11y-text-scale:var(--a11yw-scale,1);--a11y-reduced-motion:0}html.a11yw-pause{--a11y-reduced-motion:1}`,

    // Links and headings.
    // A thick underline marks every link, exactly what the label promises; no boxes or tints on menus and logos.
    `html.a11yw-links body a[href]${W}{text-decoration:underline!important;text-decoration-thickness:max(2px,.1em)!important;text-underline-offset:.2em!important}`,
    `html.a11yw-headings body :is(h1,h2,h3,h4,h5,h6,[role="heading"])${W}{outline:2px dashed currentColor!important;outline-offset:4px!important}`,

    // Big cursor.
    `html.a11yw-cursor-black,html.a11yw-cursor-black *${W}{cursor:${cursorSvg('000', 'fff')}!important}`,
    `html.a11yw-cursor-white,html.a11yw-cursor-white *${W}{cursor:${cursorSvg('fff', '000')}!important}`,

    // Pause animation: run to the end state at once (fade-ins stay visible), no transitions.
    `html.a11yw-pause *${W},html.a11yw-pause *::before,html.a11yw-pause *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;animation-delay:0s!important;transition-duration:.001ms!important;transition-delay:0s!important;scroll-behavior:auto!important}`,

    // Hide images: visually hidden but still in the accessibility tree, so screen readers are unaffected.
    `html.a11yw-hide-img-all body :is(img,svg[role="img"],[role="img"])${W}${X},html.a11yw-hide-img-decorative body :is(img[alt=""],img[role="presentation"],img[role="none"],img[aria-hidden="true"])${X}{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;clip-path:inset(50%)!important;white-space:nowrap!important}`,
    `html:is(.a11yw-hide-img-all,.a11yw-hide-img-decorative) ${all}${X}{background-image:none!important}`,
    `[data-a11yw="alt"]{display:inline-block!important;border:2px dashed currentColor!important;padding:.25em .5em!important;margin:.25em 0!important;font-style:italic!important;max-width:100%!important;box-sizing:border-box!important}`,
    `html:not(.a11yw-hide-img-all) [data-a11yw="alt"]{display:none!important}`,
    `[data-a11yw="gif"]{max-width:100%}html:not(.a11yw-pause) [data-a11yw="gif"]{display:none!important}`,
    // The GIF stays in the accessibility tree (alt still read); a still frame is drawn in its place.
    `html.a11yw-pause img[data-a11yw-paused]{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)!important}`,

    // Bigger targets: things people press or type into. Links inside sentences are left alone.
    `html.a11yw-big-targets body :is(button,select,textarea,summary,input:not([type="checkbox"],[type="radio"],[type="range"],[type="hidden"],[type="image"]),a[class*="btn"],a[class*="button"],[role="button"],[role="tab"],[role="menuitem"])${W}{min-height:48px!important;min-width:48px!important;align-content:center}`,
    // Buttons that stand in the line like a word have no height to set. :where, so that a site can hide them.
    `:where(html.a11yw-big-targets [data-a11yw-inline]){display:inline-flex;align-items:center;justify-content:center}`,
    `html.a11yw-big-targets body :is(input[type="checkbox"],input[type="radio"])${W}{min-width:28px!important;min-height:28px!important}`,

    // Larger focus outline: two-colour ring that shows on any background.
    `html.a11yw-focus-outline :focus-visible{outline:4px solid #0b5fff!important;outline-offset:3px!important;box-shadow:0 0 0 7px #fff!important}`,

    // Read aloud: show which blocks can be clicked, and the sentence being read.
    `html.a11yw-read-aloud body :is(p,li,h1,h2,h3,h4,h5,h6,td,th,blockquote,figcaption,dd,dt)${W}:hover{outline:2px dashed #0b5fff!important;outline-offset:2px!important}`,
    `::highlight(a11yw-reading){background-color:#ffeb3b;color:#000}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Page rules only the full widget needs (captions are styled when the captions module runs; the
 * skip link is inserted by the widget). Kept out of buildPageCss so the blocking head loader stays small.
 */
export const WIDGET_PAGE_CSS = [
  `html.a11yw-cc ::cue{font-family:system-ui,sans-serif;line-height:1.3;color:#fff;background-color:rgba(0,0,0,.88)}`,
  `html.a11yw-cc-large ::cue{font-size:150%}html.a11yw-cc-yellow ::cue{font-size:150%;color:#ffeb3b}html.a11yw-cc-xl ::cue{font-size:200%;background-color:#000}`,
  `a[data-a11yw="skip"]{position:fixed!important;left:8px!important;top:8px!important;z-index:2147483646!important;padding:12px 18px!important;background:#000!important;color:#fff!important;font:600 16px/1.2 system-ui,sans-serif!important;text-decoration:underline!important;border:3px solid #fff!important;border-radius:8px!important;transform:translateY(-300%)!important}`,
  `a[data-a11yw="skip"]:focus{transform:none!important;outline:3px solid #ffeb3b!important}`,
].join('');
