import { bhakootText, mangalPair, mangalText, nadiText, unknownTimeText } from '../content/en.ts';
import type { Person } from '../content/sample.ts';
import {
  NAKSHATRAS, PLANET_NAMES, SIGNS, ashtakoot, at, castChart, dashaAt, mangalDosha, moonThroughDay, scoreRange, type Ashtakoot, type Chart,
} from '../engine/index.ts';
import { compareThemes, type Comparison } from '../rules/couple.ts';
import { readThemes, type Level, type ThemeResult } from '../rules/evaluate.ts';
import { text } from '../rules/texts.ts';
import type { Rule, RulesResponse, Texts } from '../rules/types.ts';

/** Everything the results page and the PDF show, so that the two always agree. */
export type Pair<T> = [T, T];
export const both = <T, U>([a, b]: Pair<T>, f: (x: T) => U): Pair<U> => [f(a), f(b)];

export interface Unknown { notes: { name: string; text: string }[]; low: number; high: number }
export interface Dosha { name: string; state: string; lines: { lead?: string; text: string }[] }
export interface Reading {
  people: Pair<Person>; names: Pair<string>; charts: Pair<Chart>; match: Ashtakoot; doshas: Dosha[]; themes: Pair<ThemeResult[]>;
  comparisons: Comparison[]; now: number; unknown: Unknown | null; texts: Texts;
}

export function readCouple(people: Pair<Person>, data: RulesResponse, now = Date.now()): Reading {
  const names = both(people, (p) => p.name);
  const charts = both(people, castChart);
  const themes = both(charts, (c) => readThemes(c, data, data.calibration));
  const moons = both(people, (p) => (p.time === null ? moonThroughDay(p) : [castChart(p).longitude.Mo]));
  const notes = people.flatMap((p, i) => (p.time === null ? [{ name: p.name, text: unknownTimeText(at(moons, i)) }] : []));
  const match = ashtakoot(charts[0].longitude.Mo, charts[1].longitude.Mo);
  return {
    people, names, charts, themes, match, now, texts: data.texts,
    doshas: doshas(names, charts, match),
    comparisons: compareThemes(...themes, names, data.texts),
    unknown: notes.length ? { notes, ...scoreRange(...moons) } : null,
  };
}

function doshas(names: Pair<string>, charts: Pair<Chart>, match: Ashtakoot): Dosha[] {
  const mangal = both(charts, mangalDosha);
  const pair = (name: string, found: boolean, t: { fact: string; exceptions: string[] }): Dosha => ({
    name, state: !found ? 'Clear' : t.exceptions.length ? 'Present, with an exception' : 'Present',
    lines: [{ text: [t.fact, ...(found ? (t.exceptions.length ? t.exceptions : ['No standard exception applies.']) : [])].join(' ') }],
  });
  return [
    { name: 'Mangal', state: mangalPair(mangal), lines: names.map((name, i) => {
      const t = mangalText(at(charts, i), at(mangal, i));
      return { lead: `${name} is ${t.level}.`, text: [t.fact, ...t.exceptions].join(' ') };
    }) },
    pair('Nadi', match.nadiDosha !== null, nadiText(match)),
    pair('Bhakoot', match.bhakootDosha !== null, bhakootText(match)),
  ];
}

export const points = (n: number): string => String(n % 1 ? n.toFixed(1) : n);
export const signed = (n: number): string => (n > 0 ? `+${n}` : `−${-n}`);
export const LEVELS: Record<Level, string> = { low: 'Light', mid: 'Moderate', high: 'Strong' };
export const DIGNITIES = { exalted: 'exalted', debilitated: 'debilitated', 'own-sign': 'own sign' };
const STATUS: Record<Rule['status'], string> = { unverified: 'Unverified', sourced: 'Sourced', reviewed: 'Reviewed' };
export const ruleStatus = (r: Pick<Rule, 'status' | 'reviewedBy'>): string => STATUS[r.status] + (r.status === 'reviewed' && r.reviewedBy ? ` by ${r.reviewedBy}` : '');
export const degrees = (longitude: number): string => { const d = longitude % 30; return `${Math.floor(d)}° ${String(Math.floor((d % 1) * 60)).padStart(2, '0')}'`; };

export const rangeText = (u: Unknown): string => (u.low === u.high
  ? 'The score is the same whatever the birth time.'
  : `This score is for noon. Depending on the birth time, it falls between ${points(u.low)} and ${points(u.high)}.`);
export const chartText = (c: Chart): string =>
  `${c.ascendant === null ? 'Ascendant not known' : `${at(SIGNS, c.firstSign)} ascendant`}, Moon in ${at(SIGNS, c.sign.Mo)}, born under ${at(NAKSHATRAS, c.nakshatra)}, quarter ${c.pada}.`;
export const moonHousesText = (name: string): string => `${name}’s birth time is not known, so houses are counted from the Moon. In the reasons below, “ascendant” means the Moon sign.`;

const month = (t: number) => new Date(t).toLocaleDateString('en', { month: 'short', year: 'numeric' });
/** The current period and what follows. */
export function dashaText(chart: Chart, now: number, texts: Texts): string {
  const running = dashaAt(chart.dashas, now);
  if (!running) return 'Past the 120-year cycle.';
  const { maha, antar } = running;
  const next = chart.dashas[chart.dashas.indexOf(maha) + 1];
  return [
    `Now in ${PLANET_NAMES[maha.planet]}, a period of ${text(texts, `dasha.${maha.planet}`)}.`,
    ...(antar.planet !== maha.planet ? [`Within it, ${PLANET_NAMES[antar.planet]} runs until ${month(antar.end)}, bringing in ${text(texts, `dasha.${antar.planet}`)}.`] : []),
    ...(next ? [`${PLANET_NAMES[next.planet]} starts in ${month(next.start)}: ${text(texts, `dasha.${next.planet}`)}.`] : []),
  ].join(' ');
}
