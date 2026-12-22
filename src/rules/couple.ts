import { at } from '../engine/index.ts';
import type { ThemeResult } from './evaluate.ts';
import { text } from './texts.ts';
import type { Texts, Theme } from './types.ts';

/** Two people this many percentile points apart count as different. */
const DIFFERENT = 35;

/** 'one' when they differ, with `more` saying who has more of the theme: 0 or 1. */
export type ComparisonKind = 'one' | 'both' | 'neither' | 'close';
export interface Comparison { theme: Theme; percentiles: [number, number]; gap: number; kind: ComparisonKind; more: 0 | 1; text: string; ask: string }

export function comparisonText(texts: Texts, theme: string, kind: ComparisonKind, more: 0 | 1, names: readonly [string, string]): string {
  if (kind === 'close') return 'You are close to each other here.';
  return text(texts, `couple.${theme}.${kind}`).replace(/\{([AB])\}/g, (_, who) => names[who === 'A' ? more : more ? 0 : 1]);
}

/** One comment per theme, biggest gap first. */
export function compareThemes(a: readonly ThemeResult[], b: readonly ThemeResult[], names: readonly [string, string], texts: Texts): Comparison[] {
  return a.map((x, i): Comparison => {
    const y = at(b, i);
    const gap = Math.abs(x.percentile - y.percentile);
    const more = x.percentile >= y.percentile ? 0 : 1;
    const kind = gap >= DIFFERENT ? 'one' : x.level === 'high' && y.level === 'high' ? 'both' : x.level === 'low' && y.level === 'low' ? 'neither' : 'close';
    return {
      theme: x.theme, percentiles: [x.percentile, y.percentile], gap, kind, more,
      text: comparisonText(texts, x.theme.id, kind, more, names), ask: text(texts, `couple.${x.theme.id}.ask`),
    };
  }).sort((x, y) => y.gap - x.gap);
}
