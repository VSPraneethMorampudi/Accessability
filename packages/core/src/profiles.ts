import { DEFAULT_SETTINGS } from './defaults';
import type { FeatureKey, ProfileId, Settings } from './types';

export interface ProfileDef {
  id: ProfileId;
  bundle: Partial<Settings>;
  /** String key of a note shown when the profile is on (e.g. the screen-reader reassurance). */
  note?: string;
}

/**
 * A profile is a saved bundle of controls. It sets them all at once and leaves everything else the
 * visitor chose alone (see profilePatch); each control can still be changed afterwards. Bundles only
 * name visual/reading settings: no profile ever turns on speech, because speech must never start
 * without an explicit user action.
 */
export const PROFILES: readonly ProfileDef[] = [
  {
    id: 'lowVision',
    // Text size, contrast and pointer, as on phones and desktops. Link boxes are left out: on a
    // low-vision page they add clutter; the Colour blindness profile marks links instead.
    bundle: { textSize: 150, contrast: 'light', bigCursor: 'black' },
  },
  {
    id: 'screenReader',
    // Never imitates a screen reader. It removes the two things that fight one: sound that plays by
    // itself (talks over the speech, WCAG 1.4.2) and content that changes on its own (moves the text
    // under the reading cursor). Nothing visual changes, and the widget never speaks or moves focus.
    bundle: { muteSound: true, pauseAnimation: true },
    note: 'profile.screenReader.note',
  },
  {
    id: 'senior',
    bundle: {
      textSize: 125,
      lineHeight: 1.8,
      pauseAnimation: true,
      bigCursor: 'black',
      bigTargets: true,
    },
  },
  {
    id: 'dyslexia',
    bundle: {
      font: 'readable',
      textSpacing: 2,
      lineHeight: 1.8,
      shortLines: true,
      readingGuide: 'bar',
    },
  },
  {
    id: 'adhd',
    bundle: {
      focusMode: true,
      pauseAnimation: true,
      hideImages: 'decorative',
      highlightHeadings: true,
    },
  },
  {
    id: 'motor',
    bundle: { bigCursor: 'black', bigTargets: true, focusOutline: true },
    note: 'profile.motor.note',
  },
  {
    id: 'seizure',
    bundle: { pauseAnimation: true, saturation: 'low' },
    // The name promises more than any tool can keep, so the limit is said where it is switched on.
    note: 'profile.seizure.note',
  },
  {
    id: 'colourBlind',
    // A correction filter, not greyscale: greyscale takes away the colours people can still see.
    bundle: { highlightLinks: true, colourFilter: 'deuteranopia' },
    note: 'profile.colourBlind.note',
  },
];

export function getProfile(id: ProfileId): ProfileDef | undefined {
  return PROFILES.find((p) => p.id === id);
}

/**
 * What to change to switch to a profile, or to turn the current one off (id = null).
 * It takes back only what the previous profile set. Anything the visitor chose by hand stays, so
 * someone reading at 200% doesn't lose that by trying a profile.
 */
export function profilePatch(
  s: Readonly<Settings>,
  id: ProfileId | null,
  allowed: (key: FeatureKey) => boolean = () => true,
): Partial<Settings> {
  const patch: Record<string, unknown> = { profile: id };
  for (const [k, v] of Object.entries((s.profile && getProfile(s.profile)?.bundle) || {})) {
    if (s[k as FeatureKey] === v) patch[k] = DEFAULT_SETTINGS[k as FeatureKey];
  }
  for (const [k, v] of Object.entries((id && getProfile(id)?.bundle) || {})) {
    if (allowed(k as FeatureKey)) patch[k] = v;
  }
  return patch as Partial<Settings>;
}
