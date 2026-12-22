import { PLANETS } from '../engine/index.ts';
import type { Texts, Theme } from './types.ts';

export const KOOTA_IDS = ['varna', 'vashya', 'tara', 'yoni', 'maitri', 'gana', 'bhakoot', 'nadi'] as const;

/** Every text the site needs. rules:push refuses a file that lacks one. */
export const requiredTexts = (themes: readonly Theme[]): string[] => [
  ...themes.flatMap((t) => ['both', 'one', 'neither', 'ask'].map((k) => `couple.${t.id}.${k}`)),
  ...KOOTA_IDS.flatMap((id) => [`koota.${id}.title`, `koota.${id}.about`]),
  ...PLANETS.map((p) => `dasha.${p}`),
];

export function text(texts: Texts, key: string): string {
  const value = texts[key];
  if (value === undefined) throw new Error(`Missing text ${key}`);
  return value;
}
