// Match Swift's Character count for combining marks, flags and joined emoji.
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;

export function characters(value: string, limit = Infinity): string[] {
  if (!segmenter) return Array.from(value).slice(0, limit);
  const parts = segmenter.segment(value)[Symbol.iterator]();
  const result: string[] = [];
  while (result.length < limit) {
    const part = parts.next();
    if (part.done) break;
    result.push(part.value.segment);
  }
  return result;
}
