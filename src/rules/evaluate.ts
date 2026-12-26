import {
  PLANETS, PLANET_NAMES, SIGNS, aspectsHouse, aspectsPlanet, at, conjunct, dignity, ganaOf, influencesHouse, lordOfHouse, signOnHouse,
  type Chart, type Planet,
} from '../engine/index.ts';
import type { Calibration, Condition, Rule, RuleBook, SignName, SignType, Target, Test, Theme } from './types.ts';

/** The chart facts that made a condition true, used to fill in its text. */
interface Match { planets: Planet[]; sign?: number; other?: Planet }

const SIGN_TYPES: Record<SignType, (sign: number) => boolean> = {
  movable: (s) => s % 3 === 0, fixed: (s) => s % 3 === 1, dual: (s) => s % 3 === 2,
  fire: (s) => s % 4 === 0, earth: (s) => s % 4 === 1, air: (s) => s % 4 === 2, water: (s) => s % 4 === 3,
};
const signFits = (sign: number, test: { inSign: SignName[] } | { inSignType: SignType }): boolean =>
  'inSign' in test ? test.inSign.includes(at(SIGNS, sign)) : SIGN_TYPES[test.inSignType](sign);

function testPlanet(c: Chart, p: Planet, test: Test): { other?: Planet } | null {
  const yes = (ok: boolean) => (ok ? {} : null);
  const firstTarget = (targets: Target[], ok: (q: Planet) => boolean) => {
    const other = targets.map((x) => (typeof x === 'string' ? x : lordOfHouse(c, x.lordOf))).find(ok);
    return other ? { other } : null;
  };
  if ('inHouse' in test) return yes(test.inHouse.includes(c.house[p]));
  if ('inSign' in test || 'inSignType' in test) return yes(signFits(c.sign[p], test));
  if ('dignity' in test) { const d = dignity(p, c.sign[p]); return yes(d !== null && test.dignity.includes(d)); }
  if ('conjunct' in test) return firstTarget(test.conjunct, (q) => conjunct(c, p, q));
  if ('aspects' in test) return firstTarget(test.aspects, (q) => aspectsPlanet(c, p, q));
  if ('aspectsHouse' in test) return yes(test.aspectsHouse.some((h) => aspectsHouse(c, p, h)));
  return yes(test.influencesHouse.some((h) => influencesHouse(c, p, h)));
}

/** Null when the condition is false. For `all` and `any`, the facts come from the first true part that has some. */
export function match(c: Chart, when: Condition): Match | null {
  const yes = (ok: boolean): Match | null => (ok ? { planets: [] } : null);
  if ('all' in when || 'any' in when) {
    const parts = ('all' in when ? when.all : when.any).map((x) => match(c, x));
    const hits = parts.filter((m) => m !== null);
    if ('all' in when ? hits.length < parts.length : hits.length === 0) return null;
    return hits.find((m) => m.planets.length > 0 || m.sign !== undefined) ?? { planets: [] };
  }
  if ('not' in when) return yes(match(c, when.not) === null);
  if ('gana' in when) return yes(when.gana.includes(ganaOf(c.nakshatra)));
  if ('moonPhase' in when) return yes(c.waningMoon === (when.moonPhase === 'waning'));
  if ('birthTimeKnown' in when) return yes((c.housesFrom === 'ascendant') === when.birthTimeKnown);
  if ('signOnHouse' in when) {
    const sign = signOnHouse(c, when.signOnHouse);
    return signFits(sign, when) ? { planets: [], sign } : null;
  }
  const subjects = 'lordOf' in when ? [lordOfHouse(c, when.lordOf)] : PLANETS.filter((p) => when.planet.includes(p));
  const hits = subjects.flatMap((p) => { const facts = testPlanet(c, p, when); return facts ? [{ p, ...facts }] : []; });
  const first = hits[0];
  return first ? { planets: hits.map((h) => h.p), sign: c.sign[first.p], other: first.other } : null;
}

export function ordinal(n: number): string {
  const suffix = n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${suffix}`;
}

function explain(c: Chart, rule: Rule, facts: Match): string {
  let text: string | undefined;
  if (typeof rule.because === 'string') text = rule.because;
  else for (const option of rule.because) {
    const m = match(c, option.when);
    if (m) { text = option.text; facts = m; break; }
  }
  if (text === undefined) throw new Error(`Rule ${rule.id} is true but none of its texts apply`);
  const first = facts.planets[0];
  const values: Record<string, string | undefined> = {
    planet: first && PLANET_NAMES[first],
    planets: first && facts.planets.map((p) => PLANET_NAMES[p]).join(' and '),
    house: first && ordinal(c.house[first]),
    sign: facts.sign === undefined ? undefined : at(SIGNS, facts.sign),
    other: facts.other && PLANET_NAMES[facts.other],
  };
  return text.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`Rule ${rule.id} has nothing to put in {${key}}`);
    return value;
  });
}

export interface Hit { rule: Rule; why: string }
export const hits = (c: Chart, rules: readonly Rule[]): Hit[] =>
  rules.flatMap((rule) => { const m = match(c, rule.when); return m ? [{ rule, why: explain(c, rule, m) }] : []; });
export const score = (c: Chart, rules: readonly Rule[]): number => rules.reduce((sum, r) => sum + (match(c, r.when) ? r.points : 0), 0);

/** 'none' when no rule is true: a chart that says nothing about a theme is not a low score. */
export type Level = 'none' | 'low' | 'mid' | 'high';
/** One point is one verse. A single verse is too little for a strong claim, or to say that two people differ. */
export const VERSES = 2;
const NOTHING = 'Our texts say nothing about this for this chart.';
export interface ThemeResult { theme: Theme; score: number; percentile: number; level: Level; text: string; hits: Hit[]; rulesChecked: number }

/** Every theme, with how its score compares with random births. */
export function readThemes(c: Chart, book: RuleBook, calibration: Calibration): ThemeResult[] {
  return book.themes.map((theme) => {
    const rules = book.rules.filter((r) => r.theme === theme.id);
    const found = hits(c, rules);
    const total = found.reduce((sum, h) => sum + h.rule.points, 0);
    const shares = calibration[c.housesFrom === 'moon' ? 'moon' : 'full'][theme.id];
    if (!shares) throw new Error(`Theme ${theme.id} has no calibration`);
    // Half of the births with the same score count as below.
    const below = Object.entries(shares).reduce((n, [s, share]) => n + (Number(s) < total ? share : Number(s) === total ? share / 2 : 0), 0);
    const percentile = Math.max(2, Math.min(98, Math.round(below * 100)));
    const level: Level = found.length === 0 ? 'none' : total >= VERSES && percentile >= 70 ? 'high' : total <= -VERSES && percentile < 30 ? 'low' : 'mid';
    return { theme, score: total, percentile, level, text: level === 'none' ? NOTHING : theme[level], hits: found, rulesChecked: rules.length };
  });
}
