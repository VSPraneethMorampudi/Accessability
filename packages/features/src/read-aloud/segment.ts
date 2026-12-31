export interface Segment {
  start: number;
  end: number;
  text: string;
}

/** Chrome cuts off utterances after ~15 s, so no chunk may be longer than this. */
export const MAX_CHUNK = 220;

/**
 * Splits text into sentences (Intl.Segmenter where available; a regex that also knows the
 * Devanagari danda "।" and "॥" otherwise), then breaks over-long sentences at commas or spaces.
 */
export function sentences(text: string, lang: string): Segment[] {
  const out: Segment[] = [];
  const Seg = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (Seg) {
    for (const s of new Seg(lang || undefined, { granularity: 'sentence' }).segment(text)) {
      push(out, s.index, s.segment);
    }
  } else {
    const re = /[^.!?।॥\n]+[.!?।॥]*[\s\n]*|\n+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) push(out, m.index, m[0]);
  }
  return out.flatMap(splitLong);
}

function push(out: Segment[], index: number, seg: string): void {
  const lead = seg.length - seg.trimStart().length;
  const trimmed = seg.trim();
  if (!trimmed || !/[\p{L}\p{N}]/u.test(trimmed)) return;
  out.push({ start: index + lead, end: index + lead + trimmed.length, text: trimmed });
}

function splitLong(s: Segment): Segment[] {
  if (s.text.length <= MAX_CHUNK) return [s];
  const parts: Segment[] = [];
  let offset = 0;
  const t = s.text;
  while (t.length - offset > MAX_CHUNK) {
    const window = t.slice(offset, offset + MAX_CHUNK);
    let cut = Math.max(
      window.lastIndexOf(', '),
      window.lastIndexOf('، '),
      window.lastIndexOf('; '),
    );
    if (cut < MAX_CHUNK / 3) cut = window.lastIndexOf(' ');
    if (cut < MAX_CHUNK / 3) cut = MAX_CHUNK - 1;
    const piece = t.slice(offset, offset + cut + 1);
    parts.push({
      start: s.start + offset,
      end: s.start + offset + piece.length,
      text: piece.trim(),
    });
    offset += piece.length;
    while (t[offset] === ' ') offset++;
  }
  if (offset < t.length)
    parts.push({ start: s.start + offset, end: s.end, text: t.slice(offset).trim() });
  return parts.filter((p) => p.text);
}
