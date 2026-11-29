// Matching for TV search (Search.tsx): titles, actors and directors, ignoring
// case, accents and punctuation. Kept apart from the screen so it can be tested.

import type { TitleSummary } from '../lib/types';

const MAX_RESULTS = 60;

/** Lower case, no accents, punctuation as spaces: "Amélie!" → "amelie". */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

interface Indexed {
  t: TitleSummary;
  name: string;
  nameWords: string[];
  people: string[];
}

/**
 * Every word typed has to match the start of a word in the title or in an
 * actor's or director's name (or appear inside the title). Titles that match
 * by name come first.
 */
export function searchTitles(titles: TitleSummary[], query: string): TitleSummary[] {
  const words = normalize(query).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const index: Indexed[] = titles.map((t) => {
    const name = normalize(t.name);
    return {
      t,
      name,
      nameWords: name.split(' '),
      people: [...t.cast, ...t.directors].map(normalize).flatMap((p) => p.split(' ')),
    };
  });
  const phrase = words.join(' ');
  const scored: { t: TitleSummary; score: number }[] = [];
  for (const x of index) {
    let score = 0;
    let all = true;
    for (const w of words) {
      if (x.nameWords.some((n) => n.startsWith(w))) score += 3;
      else if (x.name.includes(w)) score += 2;
      else if (x.people.some((p) => p.startsWith(w))) score += 1;
      else {
        all = false;
        break;
      }
    }
    if (!all) continue;
    if (x.name.startsWith(phrase)) score += 5;
    scored.push({ t: x.t, score });
  }
  scored.sort((a, b) => b.score - a.score || a.t.name.localeCompare(b.t.name));
  return scored.slice(0, MAX_RESULTS).map((s) => s.t);
}
