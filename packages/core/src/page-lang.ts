/**
 * Which language a page is read in, and the page's own way to change it.
 *
 * Many government sites use Bhashini, the Government of India's translation plugin. It translates a
 * page where it stands and leaves `<html lang>` as it was. It keeps the visitor's choice under a name
 * any script could use for something else, so the choice only counts on pages with the plugin.
 */
const CHOICE = 'preferredLanguage';

/** The place in the page where Bhashini's plugin puts its button and its list of languages. */
export const bhashini = (doc: Document) => doc.querySelector('.bhashini-plugin-container');

/** The language chosen in Bhashini if the panel speaks it, else the one the page names. */
export function pageLang(doc: Document, known: readonly string[]): string {
  let chosen: string | null = null;
  try {
    chosen = bhashini(doc) && doc.defaultView!.localStorage.getItem(CHOICE);
  } catch {
    /* storage blocked: the plugin can't keep a choice either */
  }
  return chosen && known.includes(chosen) ? chosen : doc.documentElement.lang;
}

/** The page's own language switch, if people can see one: what the site names, else Bhashini's button. */
export function languageSwitch(
  doc: Document,
  selector: string | false | undefined,
): HTMLElement | undefined {
  if (selector === false) return undefined;
  return [...doc.querySelectorAll<HTMLElement>(selector ?? '.bhashini-dropdown-btn')].find(
    (el) => el.getClientRects().length,
  );
}
