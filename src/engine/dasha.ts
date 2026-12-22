import { at, nakshatraOf, normalizeDegrees, type Planet } from './zodiac.ts';

/** Vimshottari sequence and years, 120 in all. Ashwini starts with Ketu. */
const SEQUENCE: readonly (readonly [Planet, number])[] = [
  ['Ke', 7], ['Ve', 20], ['Su', 6], ['Mo', 10], ['Ma', 7], ['Ra', 18], ['Ju', 16], ['Sa', 19], ['Me', 17],
];
const CYCLE_YEARS = 120;
const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

/** Start and end are epoch milliseconds. The end is exclusive. */
export interface Period { planet: Planet; start: number; end: number }
export interface Mahadasha extends Period { antardashas: Period[] }

/** The nine main periods. The first one began before birth unless the Moon had just entered its star. */
export function vimshottari(moonLongitude: number, birth: Date): Mahadasha[] {
  const position = (normalizeDegrees(moonLongitude) * 27) / 360;
  const star = nakshatraOf(moonLongitude);
  const first = star % 9;
  let start = birth.getTime() - (position - star) * at(SEQUENCE, first)[1] * YEAR_MS;
  return SEQUENCE.map((_, i) => {
    const [planet, years] = at(SEQUENCE, (first + i) % 9);
    let subStart = start;
    const antardashas = SEQUENCE.map((_, j) => {
      const [subPlanet, subYears] = at(SEQUENCE, (first + i + j) % 9);
      const sub = { planet: subPlanet, start: subStart, end: subStart + ((years * subYears) / CYCLE_YEARS) * YEAR_MS };
      subStart = sub.end;
      return sub;
    });
    const maha = { planet, start, end: start + years * YEAR_MS, antardashas };
    start = maha.end;
    return maha;
  });
}

/** The main and sub-period running at a moment, or null outside the 120-year cycle. */
export function dashaAt(dashas: readonly Mahadasha[], when: number): { maha: Mahadasha; antar: Period } | null {
  const running = (d: Period): boolean => when >= d.start && when < d.end;
  const maha = dashas.find(running);
  // Rounding can leave a sliver after the last sub-period; it belongs to that sub-period.
  return maha ? { maha, antar: maha.antardashas.find(running) ?? at(maha.antardashas, 8) } : null;
}
