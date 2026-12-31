import { JOINED, contrastRatio } from '@a11yw/core';
import type { ResolvedConfig } from '@a11yw/core';
import { FONT_STACK } from './icons';
import { tokens as T } from './tokens';
import type { Scheme } from './tokens';

/** Picks black or white text for a background, whichever has more contrast. */
export function onColor(bg: string): string {
  return contrastRatio(bg, '#000000') >= contrastRatio(bg, '#ffffff') ? '#000000' : '#ffffff';
}

const scheme = (s: Scheme, accent: string, mode: 'light' | 'dark', custom = accent) =>
  `color-scheme:${mode};--surface:${s.surface};--alt:${s.alt};--text:${s.text};--muted:${s.muted};--line:${s.line};--hair:${s.hair};--accent:${custom};--on-accent:${onColor(accent)}`;

/**
 * The widget's own stylesheet, scoped to its shadow root. Host-page CSS can't reach in, and none of
 * this leaks out. Site owners can set --a11yw-accent from outside, and structural parts are exposed
 * with ::part(). See tokens.ts for the ideas behind the colours.
 */
export function buildUiCss(config: ResolvedConfig): string {
  const { accent, radius } = config.theme;
  const accentDark = contrastRatio(accent, T.dark.surface) >= 4.5 ? accent : T.accent.dark;
  const { bottom, sideOffset } = config.position;
  const { target, trigger, panelWidth } = T.size;
  const light = scheme(T.light, accent, 'light', `var(--a11yw-accent,${accent})`);
  const dark = scheme(T.dark, accentDark, 'dark');
  /** What "you changed this" looks like: yellow in a frame of the text colour. */
  const changed = `background:${T.signal};color:${T.onSignal};border-color:var(--text);box-shadow:inset 0 0 0 1px var(--text)`;

  return `
:host{all:initial!important;display:block!important;position:fixed!important;top:0!important;left:0!important;width:0!important;height:0!important;overflow:visible!important;z-index:${T.z}!important}
@media print{:host{display:none!important}}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}

/* Colours follow the page colour the visitor chose. Without one, the device's light or dark. */
.root,[data-scheme="light"]{${light}}
@media (prefers-color-scheme:dark){.root{${dark}}}
[data-scheme="dark"]{${dark}}
[data-scheme="cdark"]{${scheme(T.contrastDark, T.accent.contrastDark, 'dark')}}
[data-scheme="clight"]{${scheme(T.contrastLight, T.accent.contrastLight, 'light')}}
[data-scheme="peach"]{${scheme(T.peach, T.accent.peach, 'light')}}
.root{--r:${radius}px;--font:${T.font};--left:auto;--right:${sideOffset}px;--edge-l:auto;--edge-r:12px;font:16px/1.45 ${T.systemFont};color:var(--text)}
.root[data-side="left"]{--left:${sideOffset}px;--right:auto;--edge-l:12px;--edge-r:auto}
.root[data-font="dyslexia"]{--font:${FONT_STACK.dyslexia},"Noto Sans Devanagari","Nirmala UI"}

/* The visitor's bolder text, here as on the page. */
.root[data-bold] *{-webkit-text-stroke:min(.04em,.56px)}

.sr-only{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
h2,h3,p,ul,fieldset,legend{margin:0;padding:0;border:0;min-width:0;list-style:none}
button,select,input,a{font:inherit;color:inherit}
button,select{cursor:pointer}
h2{font-size:20px;line-height:1.2;font-weight:700}
h3{font-size:18px;line-height:1.3;font-weight:700}
.i{display:block;flex:none;width:24px;height:24px}
.tone{opacity:.2}
.hint{font-size:14px;color:var(--muted)}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
h2:focus:not(:focus-visible){outline:none}
.overlay{position:fixed;inset:0;pointer-events:none;z-index:${T.z - 1}}

/* Widths come from fit() in ui.ts as attributes. Media queries don't know when a phone shrinks a page. */
.trigger,.root>.dock,dialog{zoom:var(--far,1)}

/* The button on the page. System font, here and on .root, so that visitors who never open it download nothing. */
.trigger{position:fixed;left:var(--left);right:var(--right);bottom:${bottom}px;z-index:${T.z};display:flex;align-items:center;justify-content:center;gap:8px;min-width:${trigger}px;height:${trigger}px;padding:0 20px 0 12px;border:2px solid #fff;border-radius:${trigger / 2}px;background:var(--accent);color:var(--on-accent);font:700 16px/1 ${T.systemFont};box-shadow:0 2px 12px rgba(0,0,0,.35)}
.trigger .i{width:32px;height:32px}
.root[data-open] .trigger{visibility:hidden}
.trigger:focus-visible{outline:3px solid #000;outline-offset:3px;box-shadow:0 0 0 3px #fff,0 0 0 9px #fff}
.dot{position:absolute;top:-10px;inset-inline-end:-4px;min-width:26px;height:26px;padding:0 6px;border:2px solid #000;border-radius:13px;background:${T.signal};color:${T.onSignal};font:700 14px/22px ${T.systemFont};text-align:center}
.dot::after{content:attr(data-n)}
/* What the button is for, on the side away from the edge of the screen: picture and word stay in
   their place when it goes. */
.trigger-uses{--near:4px;order:1;grid-area:1/3/3;max-width:10em;margin:-2px 0;margin-inline-start:var(--near);font-weight:400;font-size:14px;line-height:1.2;text-align:start}
.trigger-uses span{white-space:nowrap}
.trigger-uses::first-letter{text-transform:uppercase}
.root[data-side="right"] [dir="ltr"]>.trigger-uses,.root[data-side="left"] [dir="rtl"]>.trigger-uses{order:-1;grid-column:1;margin-inline:8px var(--near)}
.root:not([data-explain]) .trigger-uses{display:none}
/* On phones the word sits under the picture, as on the tabs. The picture alone is one few people know. */
.root[data-phone] .trigger{display:grid;justify-items:center;align-content:center;gap:1px 0;height:auto;min-height:${trigger}px;padding:3px 9px 5px;border-radius:16px;font-size:14px}
.root[data-phone] .trigger>.i{grid-area:1/2;width:28px;height:28px}
.root[data-phone] .trigger-label{grid-area:2/2}
.root[data-phone] .trigger-uses{--near:12px;font-size:13px}
.root[data-phone] .trigger-uses span{display:block}

/* Dialogs. The panel has a see-through backdrop: the page behind it is the preview. */
dialog{position:fixed;margin:0;padding:0;max-width:none;max-height:none;border:1px solid var(--line);background:var(--surface);color:var(--text);font:16px/1.45 var(--font);overflow:hidden}
dialog[open]{display:flex}
.sheet{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
.panel .sheet,.structure .sheet,.reader-bar,.dock>*{zoom:var(--z,1)}
.panel{inset:12px var(--edge-r) 12px var(--edge-l);width:min(calc(${panelWidth}px*var(--z,1)),calc(100% - 24px));height:auto;border-radius:calc(var(--r) + 4px);box-shadow:0 8px 40px rgba(0,0,0,.3)}
.panel::backdrop{background:none}
.root[data-phone] :is(.panel,.structure){inset:auto 0 0;width:100%;height:calc(100% - 12px);border-width:1px 0 0;border-radius:16px 16px 0 0}
.root[data-phone] .panel:not(.searching){height:68%}
.root[data-short] .panel{overflow-y:auto}
.root[data-short] .panel .sheet{display:block}
.root[data-short] .body{overflow:visible}

.head{flex:none;display:flex;align-items:center;gap:4px;padding:8px 8px 8px 16px}
.head h2{flex:1;min-width:0}
.icon-btn,.lang,.cancel{flex:none;display:grid;place-items:center;min-width:${target}px;min-height:${target}px;padding:0;border:0;border-radius:var(--r);background:none}
.lang,.cancel{padding:0 10px;font-weight:700;text-decoration:underline;text-underline-offset:.2em}
select.lang{max-width:9em;border:1px solid var(--line);background:var(--surface);text-decoration:none}

/* Tabs: a picture and a word. Yellow and a number say how many settings are on in there. */
.tabs{flex:none;display:flex;flex-wrap:wrap;padding:0 8px;border-bottom:1px solid var(--hair)}
.tab{position:relative;flex:1 1 0;min-width:max-content;min-height:62px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 5px 8px;border:0;border-radius:var(--r) var(--r) 0 0;background:none;color:var(--muted);font-size:14px;font-weight:700;line-height:1.2}
.tab[aria-selected="true"]{color:var(--text)}
.tab[aria-selected="true"]::after{content:"";position:absolute;inset:auto 4px -1px;height:4px;border-radius:2px 2px 0 0;background:var(--text)}
.tab .n{position:absolute;top:2px;inset-inline-start:calc(50% + 7px);min-width:20px;padding:0 5px;border:1px solid var(--text);border-radius:10px;background:${T.signal};color:${T.onSignal};font-size:13px;line-height:18px}

.search{flex:none;position:relative;display:flex;align-items:center;gap:4px;padding:7px 8px 7px 16px;border-bottom:1px solid var(--hair)}
.search input::-webkit-search-cancel-button{display:none}
.searching .find{display:none}
.search>.i{position:absolute;inset-inline-start:28px;pointer-events:none}
.search input{flex:1;min-width:0;min-height:${target}px;padding:0 12px 0 46px;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);appearance:none;-webkit-appearance:none}
.search input::placeholder{color:var(--muted);opacity:1}

.body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:20px 16px 24px}
.pane>*+*{margin-top:26px}
.pane>h3[hidden]+*{margin-top:0}
.pane>.tog+.tog{margin-top:0;border-top:1px solid var(--hair)}
.searching .pane:not([hidden])~.pane{margin-top:32px}
.pane>h3{padding-bottom:6px;border-bottom:2px solid var(--text)}

/* Choices: one strip of equal cells, each with a sample of what it does. The native radio covers
   its cell, so keyboard, screen readers and voice control work as they do everywhere. */
legend{float:left;width:100%;margin-bottom:8px;font-weight:700}
.opts{clear:both;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
.opt{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:${target}px;margin-inline-start:-1px;padding:8px 4px;border:1px solid var(--line);background:var(--surface);font-size:14px;line-height:1.2;text-align:center;overflow-wrap:anywhere;cursor:pointer}
.opt:has(.art){justify-content:flex-start}
.opt:first-child{margin:0;border-start-start-radius:var(--r);border-end-start-radius:var(--r)}
.opt:last-child{border-start-end-radius:var(--r);border-end-end-radius:var(--r)}
.opt input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.opt:has(:checked){z-index:1;border-color:var(--text);box-shadow:inset 0 0 0 1px var(--text);font-weight:700}
.opt:not(.own):has(:checked){${changed}}
.opt:not(.own):has(:checked)::after{content:"";position:absolute;top:6px;inset-inline-end:8px;width:6px;height:11px;border:solid;border-width:0 3px 3px 0;transform:rotate(45deg)}
.opt:has(:focus-visible){z-index:2;outline:3px solid var(--accent);outline-offset:2px}
fieldset:disabled .opt{opacity:.55;cursor:not-allowed}
fieldset .hint{margin-top:8px}

/* On/off: the whole row is the button. It says On or Off in words, next to the switch. */
.toggle{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 0;border:0;background:none;text-align:start;line-height:1.3}
.toggle .name{flex:1;min-width:0;text-wrap:balance}
.toggle .i{width:28px;height:28px}
.state{color:var(--muted);font-size:14px}
.switch{flex:none;position:relative;width:50px;height:30px;border:2px solid var(--line);border-radius:15px}
.switch::before{content:"";position:absolute;top:4px;inset-inline-start:4px;width:18px;height:18px;border-radius:50%;background:var(--line)}
.toggle[aria-pressed="true"] .state{color:var(--text);font-weight:700}
.toggle[aria-pressed="true"] .switch{background:${T.signal};border-color:var(--text)}
.toggle[aria-pressed="true"] .switch::before{inset-inline-start:24px;background:${T.onSignal}}
.toggle[aria-pressed="true"] .tone,.tab.on .tone{fill:${T.signal};opacity:1}
.tog .hint{padding:0 0 12px 40px}

.row{display:flex;flex-wrap:wrap;gap:8px}
.btn{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:${target}px;padding:6px 14px;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);color:var(--text);font-weight:700;line-height:1.2}
.pane>.row+.row{margin-top:8px}
/* The sign Indian websites use for "language". */
.aa{font-size:18px;letter-spacing:.06em}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.btn[aria-disabled="true"]{border-color:var(--hair);background:none;color:var(--muted);font-weight:400;cursor:default}

/* Ready-made sets of settings. */
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr));grid-auto-flow:dense;gap:8px;margin-top:12px}
.tile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:12px;border:1px solid var(--line);border-radius:var(--r);background:var(--surface);text-align:start;line-height:1.25}
.tile .i{width:32px;height:32px;margin-bottom:4px}
.tile-name{font-weight:700}
.tile-desc{color:var(--muted);font-size:14px}
.tile[aria-pressed="true"]{position:relative;${changed}}
.tile[aria-pressed="true"] .tile-desc{color:inherit}
.tile[aria-pressed="true"]::after{content:"";position:absolute;top:14px;inset-inline-end:18px;width:8px;height:15px;border:solid;border-width:0 3px 3px 0;transform:rotate(45deg)}
/* The note about a set follows its tile in reading order and takes the next full row on screen. */
.notes{grid-column:1/-1;display:grid;gap:8px;padding:4px 0 8px}
.tile[hidden]+.notes{display:none}
.note{font-size:15px}

.about{display:flex;flex-direction:column;align-items:flex-start;padding-top:12px;border-top:1px solid var(--hair)}
.link{display:flex;align-items:center;gap:10px;min-height:${target}px;margin-inline-start:-8px;padding:4px 8px;border:0;border-radius:var(--r);background:none;color:var(--text);text-align:start;text-decoration:underline;text-underline-offset:.2em}
.about .hint{margin-top:8px}
.empty{padding:24px 0;color:var(--muted)}

.alert-msg{flex:none;padding:12px 16px;border-top:2px solid var(--text);background:var(--alt)}
.status{flex:none;display:flex;align-items:center;gap:8px;padding:8px 16px;border-top:1px solid var(--hair)}
.status .btn{flex:0 1 auto;padding:6px 12px 6px 10px}
.status-text{flex:1 1 0;color:var(--muted);font-size:14px;line-height:1.25}
.status.on .status-text{flex:0 1 auto;margin-inline-end:auto;padding:5px 10px;border:1px solid var(--text);border-radius:var(--r);${changed};font-weight:700}

/* Narrow phones, or large text on any phone: words before pictures where both don't fit. */
.root[data-narrow] .tab{padding-inline:2px;font-size:13px}
.root[data-narrow] .opt{padding-inline:2px}
/* OpenDyslexic is about a third wider than other fonts. */
.root:is([data-narrow],[data-font="dyslexia"]) .status .i{display:none}
.root:is([data-narrow],[data-font="dyslexia"]) .status .btn{padding-inline:11px}
.root[data-font="dyslexia"] .tabs{display:grid;grid-template-columns:repeat(3,1fr)}
.root[data-font="dyslexia"] .opt{font-size:13px}

/* Samples of what a choice does. */
.art{pointer-events:none;display:grid;place-items:center;height:32px;font-weight:700;line-height:1}
.art-size{display:block;height:36px;font-size:32px;line-height:36px}
.art-word{font-size:18px;white-space:nowrap}
.art-svg svg{width:26px;height:26px}
.sw{display:flex;align-items:center;justify-content:center;gap:3px;width:44px;height:32px;border:1px solid #767676;border-radius:4px;font-size:17px;background:var(--site-bg,#fff);color:var(--site-text,#000)}
.sw span+span{text-decoration:underline;color:var(--site-link,#00c)}
.sw-dark{background:#000;color:#fff}.sw-dark span+span{color:#ffeb3b}
.sw-light{background:#fff;color:#000}.sw-light span+span{color:#00c}
.sw-peach{background:${T.peach.surface};color:#000}.sw-peach span+span{color:#00a}
.sw-invert{filter:invert(1) hue-rotate(180deg)}
.sat,.cv{display:flex;align-items:center;gap:3px}
.sat i{width:10px;height:22px;border-radius:2px;background:#d8464b}.sat i+i{background:#2f9e5b}.sat i+i+i{background:#1f7ae0}
.sat-low{filter:saturate(.4)}.sat-high{filter:saturate(1.8)}.sat-mono{filter:grayscale(1)}
.cv i{width:18px;height:18px;border-radius:50%;background:#d8464b}.cv i+i{background:#2f9e5b}
.cv-off i+i{background:#1f7ae0}.cv-tritanopia i{background:#1f7ae0}.cv-tritanopia i+i{background:#e0b400}
.cur-off{transform:scale(.7)}.cur-black{fill:#000;stroke:#fff}.cur-white{fill:#fff;stroke:#000}
.cc{height:auto;margin:4px 0;padding:3px 5px;border-radius:3px;background:#000;color:#fff;font-size:12px}
.cc-off{background:none;color:inherit;box-shadow:inset 0 0 0 1px}.cc-large{font-size:15px}.cc-yellow{font-size:15px;color:#ffeb3b}.cc-xl{font-size:19px}

/* What floats over the page: messages above the reading controls, never on top of each other. */
.dock{position:fixed;inset:auto 0 ${bottom}px;z-index:${T.z};display:flex;flex-direction:column;align-items:center;gap:12px;padding:0 12px;pointer-events:none}
.root[data-slim]>.dock{bottom:${bottom + trigger + 14}px}
dialog .dock{bottom:12px}
.dock>*{pointer-events:auto;max-width:100%;border:1px solid var(--line);border-radius:calc(var(--r) + 4px);background:var(--surface);color:var(--text);font:16px/1.4 var(--font);box-shadow:0 4px 24px rgba(0,0,0,.35)}
.toast{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;width:460px;padding:12px 12px 12px 16px}
.toast>span{flex:1 1 220px}
.toast .btn{flex:0 1 auto}
.player{display:flex;gap:2px;padding:4px}
.pbtn{flex:1 1 0;min-width:58px;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:4px;border:0;border-radius:var(--r);background:none;font-size:14px;font-weight:700;line-height:1.2}
.rate{font-size:17px;line-height:24px}

/* Reader view: the whole screen, with its own text size and colours. */
.reader{inset:0;width:100%;height:100%;border:0}
.reader::backdrop{background:#000}
.reader-bar{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 8px 8px 16px;border-bottom:1px solid var(--hair)}
.reader-title{flex:1 1 140px}
.reader-title p{color:var(--muted);font-size:14px}
.reader-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.root[data-slim] .reader-tools{order:1}
/* A sign, not a word: the button's name says what it does. */
[data-sign]::before{content:attr(data-sign)}
.reader-tools .btn{flex:none;min-width:${target}px}
.reader-tools .opt{padding:8px 14px}
.reader-scroll{flex:1;min-height:0;overflow-y:auto;padding:32px 20px 140px}
.reader-body{max-width:34em;margin:0 auto;line-height:1.75;overflow-wrap:break-word}
:is(.reader-body,.reader-body *){letter-spacing:var(--ls)}
:is(.reader-body,.reader-body *):is(${JOINED}){letter-spacing:normal}
.reader-body :is(h1,h2,h3,h4){margin:1.4em 0 .5em;font-size:1.25em;line-height:1.3;font-weight:700}
.reader-body h1{margin-top:0;font-size:1.7em}
.reader-body h2{font-size:1.4em}
.reader-body :is(p,ul,ol,dl,table,figure,blockquote,pre){margin:0 0 1em}
.reader-body ul{padding-inline-start:1.4em;list-style:disc}
.reader-body a{color:var(--accent);text-decoration:underline;text-underline-offset:.15em}
.reader-body img{max-width:100%;height:auto}
.reader-body table{width:100%;border-collapse:collapse;font-size:.9em}
.reader-body :is(th,td){padding:.4em .6em;border:1px solid var(--line);text-align:start;vertical-align:top}
.reader-body blockquote{margin-inline:0;padding-inline-start:1em;border-inline-start:4px solid var(--line)}
::highlight(a11yw-reading){background-color:#ffeb3b;color:#000}

.structure{inset:0;margin:auto;width:min(calc(560px*var(--z,1)),calc(100% - 24px));height:min(80%,720px);border-radius:calc(var(--r) + 4px)}
.structure::backdrop{background:rgba(0,0,0,.5)}
.structure .set{flex:none;padding:0 16px 12px}
.list{flex:1;min-height:0;overflow-y:auto;border-top:1px solid var(--hair);padding:4px 8px 12px}
.item{width:100%;min-height:${target}px;padding:8px 12px;border:0;border-radius:var(--r);background:none;text-align:start}
.item b{display:inline-block;min-width:2em;color:var(--muted)}
.list .empty{padding:24px 12px}

/* Only where a pointer can hover: on touch screens the last thing tapped would stay grey. */
@media (hover:hover){
  :is(.icon-btn,.lang,.cancel,.tab,.link,.item,.pbtn,.btn:not(.primary,[aria-disabled="true"]),.opt.own,.opt:not(:has(:checked)),.tile[aria-pressed="false"]):hover{background:var(--alt)}
  .toggle:hover .name{text-decoration:underline;text-underline-offset:.2em}
  .btn.primary:hover{box-shadow:0 0 0 2px var(--accent)}
  .trigger:hover{box-shadow:0 2px 12px rgba(0,0,0,.35),0 0 0 3px var(--accent)}
}

/* Movement only shows what a press did, and never for people who asked for less of it. */
@media (prefers-reduced-motion:no-preference){
  .root:not([data-still]) .panel[open]{animation:a11yw-in .16s ease-out}
  .root:not([data-still]) .switch::before{transition:inset .12s}
  @keyframes a11yw-in{from{opacity:0;transform:translateY(12px)}}
}
/* High contrast mode: the system picks the colours, so state is shown with its highlight colour. */
@media (forced-colors:active){
  .tile,.btn,.trigger,.search input,.dock>*{border:1px solid ButtonText}
  .opt:has(:checked),.opt:not(.own):has(:checked),.tile[aria-pressed="true"],.toggle[aria-pressed="true"] .switch,.status.on .status-text,.tab .n,.dot,.tab[aria-selected="true"]::after{forced-color-adjust:none;background:Highlight;color:HighlightText;border-color:Highlight}
  .switch::before{forced-color-adjust:none;background:ButtonText}
  .toggle[aria-pressed="true"] .switch::before{background:HighlightText}
  :focus-visible,.opt:has(:focus-visible){outline-color:Highlight}
  .toggle[aria-pressed="true"] .tone,.tab.on .tone{opacity:.2;fill:currentColor}
}
`;
}
