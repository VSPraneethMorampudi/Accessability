import { h } from '@a11yw/core';
import type { HostContext, I18n, ResolvedConfig, SettingsStore } from '@a11yw/core';
import type { ControlMeta, Group, PageStructure, Readable, Speaker } from '@a11yw/features';
import { icon } from './icons';

export interface StructureApi {
  collectStructure(ctx: HostContext): PageStructure;
  jumpTo(el: Element): void;
}

export interface ReaderApi {
  extractReadable(ctx: HostContext): Readable;
}

export interface UIOptions {
  doc: Document;
  config: ResolvedConfig;
  store: SettingsStore;
  i18n: I18n;
  /** Controls the site enabled, in panel order. */
  controls: readonly ControlMeta[];
  groups: readonly Group[];
  readAloudEnabled: boolean;
  pageStructureEnabled: boolean;
  readerViewEnabled?: boolean;
  loadReader?(): Promise<ReaderApi>;
  loadSpeaker(): Promise<Speaker>;
  loadStructure(): Promise<StructureApi>;
  onOpenChange(open: boolean): void;
  /** Everything the widget says, in this language from now on. */
  setLang(lang: string): void;
  /** Called before the panel opens: the page may have been translated since the last look. */
  followPage(): void;
}

/**
 * A dialog with its own live region, because everything outside an open modal is inert. Its content
 * lives in the sheet, which is rebuilt while the dialog and the live region stay.
 */
export interface Dialog {
  dlg: HTMLDialogElement;
  sheet: HTMLElement;
}

/** What the parts of the UI (panel, reader, page structure, player) get from the shell in ui.ts. */
export interface Kit extends UIOptions {
  t(key: string, vars?: Record<string, string | number>): string;
  /** The page, once the widget is mounted. */
  page(): HostContext | null;
  announce(msg: string): void;
  dialog(name: string, titleId: string): Dialog;
  /** Opens a dialog on top of whatever is open and focuses its heading. Escape goes to `onBack`. */
  show(d: Dialog, onBack: () => void): void;
  /** Closes every dialog without moving focus, because focus is about to go into the page. */
  leave(): void;
}

/** A native button: icon, then text. Pass '' for a part it doesn't have. */
export function button(
  cls: string,
  name: string,
  text: string,
  onclick: (e: Event) => void,
  attrs: Record<string, string | boolean> = {},
): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: cls, ...attrs, onclick },
    name && icon(name),
    text && h('span', {}, text),
  );
}

/** An icon-only button. The name is spoken by assistive tech and shown as a tooltip. */
export const iconButton = (name: string, label: string, onclick: (e: Event) => void, attrs = {}) =>
  button('icon-btn', name, '', onclick, { 'aria-label': label, title: label, ...attrs });

export const liveRegion = () =>
  h('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
