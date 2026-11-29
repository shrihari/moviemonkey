import { describe, expect, it } from 'vitest';
import type { TitleSummary } from '../lib/types';
import { normalize, searchTitles } from './match';

const t = (id: string, name: string, cast: string[] = [], directors: string[] = []): TitleSummary =>
  ({ id, name, cast, directors, kind: 'movie' }) as unknown as TitleSummary;

const library = [
  t('1', 'Amélie', ['Audrey Tautou'], ['Jean-Pierre Jeunet']),
  t('2', 'The Matrix', ['Keanu Reeves', 'Carrie-Anne Moss'], ['Lana Wachowski']),
  t('3', 'John Wick', ['Keanu Reeves']),
  t('4', 'Matrimony', ['Someone Else']),
  t('5', 'Spider-Man: No Way Home', ['Tom Holland']),
];
const ids = (q: string) => searchTitles(library, q).map((x) => x.id);

describe('TV search', () => {
  it('ignores case, accents and punctuation', () => {
    expect(normalize('Amélie!')).toBe('amelie');
    expect(ids('amel')).toEqual(['1']);
    expect(ids('spiderman')).toEqual([]);
    expect(ids('spider man')).toEqual(['5']);
  });

  it('finds titles by actor or director, title matches first', () => {
    expect(ids('keanu')).toEqual(['3', '2']);
    expect(ids('wachowski')).toEqual(['2']);
    expect(ids('matri')).toEqual(['4', '2']); // a title that starts with it comes first
  });

  it('needs every word to match', () => {
    expect(ids('matrix keanu')).toEqual(['2']);
    expect(ids('matrix tom')).toEqual([]);
  });

  it('returns nothing for an empty search', () => {
    expect(ids('   ')).toEqual([]);
  });
});
