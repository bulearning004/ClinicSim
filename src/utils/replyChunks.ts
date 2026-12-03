/**
 * Splits a complete Thai patient reply into brief natural chunks for progressive display
 * without requiring backend streaming.
 */
export function splitReplyIntoChunks(text: string): string[] {
  const clean = text.trim();
  if (!clean) return [];

  const tokens: string[] = [];

  if (typeof Intl !== 'undefined' && typeof (Intl as any).Segmenter === 'function') {
    try {
      const segmenter = new (Intl as any).Segmenter('th', { granularity: 'word' });
      for (const part of segmenter.segment(clean)) {
        if (part.segment) {
          tokens.push(part.segment);
        }
      }
    } catch {
      // Fallback below
    }
  }

  if (tokens.length === 0) {
    // Character-group fallback for environments without Intl.Segmenter
    const chars = Array.from(clean);
    for (let i = 0; i < chars.length; i += 4) {
      tokens.push(chars.slice(i, i + 4).join(''));
    }
  }

  // Group small word tokens into ~12–24 chunk steps so a typical reply reveals smoothly in ~1.2–2.5s
  const targetStepCount = Math.min(20, Math.max(4, Math.ceil(clean.length / 10)));
  const tokensPerChunk = Math.max(1, Math.ceil(tokens.length / targetStepCount));

  const chunks: string[] = [];
  for (let i = 0; i < tokens.length; i += tokensPerChunk) {
    chunks.push(tokens.slice(i, i + tokensPerChunk).join(''));
  }

  return chunks;
}
