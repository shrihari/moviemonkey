// Search for the TV: an on-screen keyboard for the remote on the left, results
// on the right. Matches titles, actors and directors, and searches the library
// the TV already has, so nothing new is needed from the computer.

import clsx from 'clsx';
import { Delete } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import type { TitleSummary } from '../lib/types';
import { searchTitles } from './match';
import { digitOf, onKeys } from './nav';
import { PosterCard } from './ui';

const KEYS = 'abcdefghijklmnopqrstuvwxyz1234567890'.split('');
export function SearchPanel({
  titles,
  query,
  setQuery,
  onOpen,
}: {
  titles: TitleSummary[];
  query: string;
  setQuery: (q: string | ((q: string) => string)) => void;
  onOpen: (t: TitleSummary) => void;
}) {
  const results = useMemo(() => searchTitles(titles, query), [titles, query]);
  const root = useRef<HTMLDivElement>(null);
  // Only while this screen is the one showing (screens underneath stay mounted).
  const showing = () => !!root.current && root.current.offsetParent !== null;
  const type = (s: string) => setQuery((q) => (q + s).replace(/^ +/, '').slice(0, 60));
  const erase = () => setQuery((q) => q.slice(0, -1));

  // The remote's number keys, and a keyboard's Backspace (BACK on the remote still goes back).
  useEffect(
    () =>
      onKeys((key, e) => {
        if (!showing()) return false;
        if (key === 'digit') {
          type(digitOf(e) ?? '');
          return true;
        }
        if (key === 'back' && e.key === 'Backspace' && query) {
          erase();
          return true;
        }
        return false;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query],
  );
  // Letters from a USB keyboard or a TV's own keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!showing() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 && /[\p{L}\p{N} ]/u.test(e.key) && !/[0-9]/.test(e.key)) {
        e.preventDefault();
        type(e.key.toLowerCase());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const key =
    'h-[4.6rem] rounded-xl bg-white/8 font-semibold text-ink transition-[transform,background-color,color] duration-150 focus:bg-white focus:text-black focus:scale-110';
  return (
    <div ref={root} className="pt-[9rem] px-24 pb-24 flex items-start gap-16">
      <div data-nav-row="top" className="sticky top-[9rem] w-[32rem] shrink-0">
        <div className="h-20 flex items-center border-b-2 border-white/20 font-display text-[2.6rem] font-semibold">
          {query ? <span className="truncate">{query}</span> : <span className="text-ink-3">Search</span>}
          <span className="caret ml-1 w-[0.2rem] h-[2.6rem] bg-accent" />
        </div>
        <div data-nav-group className="mt-8 grid grid-cols-6 gap-2">
          {KEYS.map((k) => (
            <button
              key={k}
              data-nav
              data-nav-id={`key-${k}`}
              onClick={() => type(k)}
              className={clsx(key, 'text-[1.9rem]')}
            >
              {k}
            </button>
          ))}
          <button
            data-nav
            data-nav-id="key-space"
            onClick={() => type(' ')}
            className={clsx(key, 'col-span-3 text-[1.5rem]')}
          >
            Space
          </button>
          <button
            data-nav
            data-nav-id="key-delete"
            onClick={erase}
            aria-label="Delete"
            className={clsx(key, 'col-span-1 flex items-center justify-center')}
          >
            <Delete className="size-8" />
          </button>
          <button
            data-nav
            data-nav-id="key-clear"
            onClick={() => setQuery('')}
            className={clsx(key, 'col-span-2 text-[1.5rem]')}
          >
            Clear
          </button>
        </div>
      </div>
      <div className="flex-1 min-w-0">
        {!query.trim() ? (
          <p className="pt-6 text-[1.8rem] leading-relaxed text-ink-2 max-w-[40rem]">
            Find a movie or show by its title, or by an actor or director.
          </p>
        ) : results.length === 0 ? (
          <p className="pt-6 text-[1.8rem] text-ink-2">Nothing matches “{query.trim()}”.</p>
        ) : (
          <div className="grid grid-cols-5 gap-x-6 gap-y-8">
            {results.map((t) => (
              <div key={t.id} data-nav-row="">
                <PosterCard fluid t={t} navId={`search-${t.id}`} onOpen={() => onOpen(t)} />
                <div className="mt-3 text-[1.3rem] font-medium text-ink-2 truncate">{t.name}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
