import { ALLOWED, DEFAULT_SETTINGS, PROFILE_IDS, SCHEMA_VERSION } from './defaults';
import { migrate } from './migrations';
import type { Settings, SettingKey } from './types';

const LANG_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

export function isValidValue(key: SettingKey, value: unknown): boolean {
  // Own keys only: "__proto__" or "constructor" must never reach the lookup below.
  if (!Object.prototype.hasOwnProperty.call(ALLOWED, key)) return false;
  const rule = ALLOWED[key];
  if (rule === 'lang') return value === null || (typeof value === 'string' && LANG_RE.test(value));
  if (rule === 'profile')
    return value === null || (PROFILE_IDS as readonly unknown[]).includes(value);
  return rule.includes(value);
}

/**
 * Turns anything (parsed JSON from storage, a value from another tab) into a valid Settings object.
 * Unknown keys are dropped; invalid values fall back to their default. Never throws.
 */
export function sanitize(input: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (!input || typeof input !== 'object') return out;
  const migrated = migrate(input as Record<string, unknown>);
  for (const key of Object.keys(ALLOWED) as SettingKey[]) {
    const value = migrated[key];
    if (value !== undefined && isValidValue(key, value)) {
      (out as unknown as Record<string, unknown>)[key] = value;
    }
  }
  out.v = SCHEMA_VERSION;
  return out;
}

export function parseStored(raw: string | null): Settings | null {
  if (!raw) return null;
  try {
    return sanitize(JSON.parse(raw));
  } catch {
    return null;
  }
}
