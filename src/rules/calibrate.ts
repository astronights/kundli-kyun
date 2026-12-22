import { castChart } from '../engine/index.ts';
import { score } from './evaluate.ts';
import type { Calibration, RuleBook } from './types.ts';

/**
 * Scores repeatable random births (India, 1970 to 2005) so that a person's score can be
 * given as a percentile. Run it again whenever a rule's condition or points change.
 */
export function calibrate(book: RuleBook, births = 6000): Calibration {
  let seed = 11;
  const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const two = (n: number): string => String(n).padStart(2, '0');
  const themes = book.themes.map((t) => ({ id: t.id, rules: book.rules.filter((r) => r.theme === t.id) }));
  const empty = () => Object.fromEntries(themes.map((t) => [t.id, {}]));
  const result: Calibration = { full: empty(), moon: empty() };
  for (let i = 0; i < births; i++) {
    const date = `${1970 + Math.floor(rnd() * 36)}-${two(1 + Math.floor(rnd() * 12))}-${two(1 + Math.floor(rnd() * 28))}`;
    const time = `${two(Math.floor(rnd() * 24))}:${two(Math.floor(rnd() * 60))}`;
    for (const mode of ['full', 'moon'] as const) {
      const chart = castChart({ date, time: mode === 'moon' ? null : time, latitude: 10 + rnd() * 20, longitude: 72 + rnd() * 16, timeZone: 'Asia/Kolkata' });
      for (const t of themes) {
        const s = score(chart, t.rules);
        const counts = result[mode][t.id]!;
        counts[s] = (counts[s] ?? 0) + 1;
      }
    }
  }
  for (const mode of [result.full, result.moon])
    for (const counts of Object.values(mode)) for (const s of Object.keys(counts)) counts[s] = Number((counts[s]! / births).toFixed(4));
  return result;
}
