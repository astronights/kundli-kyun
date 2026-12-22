import { at } from '../engine/index.ts';
import type { ThemeResult } from './evaluate.ts';
import { text } from './texts.ts';
import type { Texts, Theme } from './types.ts';

/** Two people this many percentile points apart count as different. */
const DIFFERENT = 35;

export interface Comparison { theme: Theme; percentiles: [number, number]; gap: number; text: string; ask: string }

/** One comment per theme, biggest gap first. */
export function compareThemes(a: readonly ThemeResult[], b: readonly ThemeResult[], names: readonly [string, string], texts: Texts): Comparison[] {
  return a.map((x, i) => {
    const y = at(b, i);
    const key = `couple.${x.theme.id}`;
    const gap = Math.abs(x.percentile - y.percentile);
    const [more, less] = x.percentile >= y.percentile ? names : [names[1], names[0]];
    const comment =
      gap >= DIFFERENT ? text(texts, `${key}.one`).replace(/\{([AB])\}/g, (_, who) => (who === 'A' ? more : less))
      : x.level === 'high' && y.level === 'high' ? text(texts, `${key}.both`)
      : x.level === 'low' && y.level === 'low' ? text(texts, `${key}.neither`)
      : 'You are close to each other here.';
    return { theme: x.theme, percentiles: [x.percentile, y.percentile] as [number, number], gap, text: comment, ask: text(texts, `${key}.ask`) };
  }).sort((x, y) => y.gap - x.gap);
}
