import en from './en.json';
import hi from './hi.json';

/**
 * Bundled locales. v1 ships English and Hindi. v2 adds te, ta, bn, mr, gu, kn, ml, or, pa and ur
 * (right-to-left): add a JSON file here with the same keys; missing keys fall back to English.
 * Site owners can override any string at init: strings: { hi: { trigger: '...' } }.
 */
export const LOCALES: Record<string, Record<string, string>> = { en, hi };

export { en, hi };
