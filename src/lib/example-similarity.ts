/**
 * Which past examples look like this document? Shared words, nothing else: two
 * devis from the same garage share their header, their labels and their name.
 */
export function similarWords(text: string): Set<string> {
  return new Set(
    (text || '')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length > 2),
  );
}

/** The `k` items closest to `query`, closest first; unrelated ones are left out. */
export function mostSimilar<T>(query: string, items: T[], textOf: (item: T) => string, k: number): T[] {
  const wanted = similarWords(query);
  return items
    .map((item) => {
      const words = similarWords(textOf(item));
      let shared = 0;
      for (const w of words) if (wanted.has(w)) shared++;
      return { item, score: shared / (wanted.size + words.size - shared || 1) };
    })
    .filter((s) => s.score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((s) => s.item);
}
