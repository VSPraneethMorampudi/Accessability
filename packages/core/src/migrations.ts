import { SCHEMA_VERSION } from './defaults';

type Raw = Record<string, unknown>;

/**
 * Migrations keyed by the version they upgrade FROM. Each returns an object at version + 1.
 * Rule: patch and minor releases never change the saved format; a new entry here is a major change.
 *
 * Example for a future v2 that renames `bigCursor` to `cursor`:
 *   1: (o) => { const { bigCursor, ...rest } = o; return { ...rest, cursor: bigCursor, v: 2 }; },
 */
export const MIGRATIONS: Record<number, (o: Raw) => Raw> = {
  // v0 was the unreleased prototype, which stored booleans for contrast.
  0: (o) => ({ ...o, contrast: o.contrast === true ? 'dark' : o.contrast, v: 1 }),
};

export function migrate(input: Raw): Raw {
  let obj = { ...input };
  let v = typeof obj.v === 'number' && Number.isInteger(obj.v) ? obj.v : 0;
  // A newer saved format than this build understands: keep only what validates, don't downgrade.
  if (v > SCHEMA_VERSION) return obj;
  while (v < SCHEMA_VERSION) {
    const step = MIGRATIONS[v];
    obj = step ? step(obj) : { ...obj, v: v + 1 };
    v += 1;
  }
  return obj;
}
