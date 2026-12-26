import type { KootaResult } from '../engine/index.ts';
import type { Person } from '../content/sample.ts';
import { isAdult } from '../form/details.ts';
import type { PersonReading, Reading } from '../report/reading.ts';
import { STRONGEST } from '../report/reading.ts';
import type { ComparisonKind } from '../rules/couple.ts';
import { KOOTA_IDS } from '../rules/texts.ts';

/**
 * What a private link holds. It says how two people compare and nothing about either chart.
 *
 * Keep it this small. Measured on 8,000 random births, with the partner's birth fully known, one in
 * about 1,500 other births gives the same link. With an earlier set of rules:
 * adding all nine themes makes that one in 50,000, and
 * each person's own levels one in 150,000, enough to work out a birthday from someone's age.
 */
export interface SharedCouple {
  v: 1;
  /** Missing from links made before one person could be shared. */
  kind?: 'couple';
  names: [string, string];
  /** In KOOTA_IDS order. */
  points: number[];
  /** Whose birth time is not known, and the lowest and highest score that leaves. */
  unknown: { who: [boolean, boolean]; low: number; high: number } | null;
  /** Mangal, Nadi, Bhakoot. */
  doshas: [string, string, string];
  /** Biggest first. */
  differences: { theme: string; kind: ComparisonKind; more: 0 | 1 }[];
}

/**
 * One person's highlights. Measured on 8,000 random births, about one in 200 gives the same link.
 * The birth star or ascendant would make it several times narrower, so both stay out, and the themes
 * are not in order of strength.
 */
export interface Highlights {
  v: 1;
  kind: 'one';
  name: string;
  /** 0 to 11, or null when it changed on the birth day and the time is not known. */
  moon: number | null;
  themes: string[];
}
export type Shared = SharedCouple | Highlights;

export const DIFFERENCES = 3;
export const MAX: Record<KootaResult['id'], number> = { varna: 1, vashya: 2, tara: 3, yoni: 4, maitri: 5, gana: 6, bhakoot: 7, nadi: 8 };
const NAME = 80;

export const toHighlights = (r: PersonReading): Highlights =>
  ({ v: 1, kind: 'one', name: r.name.slice(0, NAME), moon: r.moonCertain ? r.chart.sign.Mo : null, themes: r.strongest.map((t) => t.theme.id) });
/** A child's reading is never put on the server, even locked. */
export const canLink = (p: Person): boolean => isAdult(p.date);

export function toShared(r: Reading): SharedCouple {
  return {
    v: 1,
    names: [r.names[0].slice(0, NAME), r.names[1].slice(0, NAME)],
    points: KOOTA_IDS.map((id) => r.match.kootas.find((k) => k.id === id)!.points),
    unknown: r.unknown && { who: [r.people[0].time === null, r.people[1].time === null], low: r.unknown.low, high: r.unknown.high },
    doshas: r.doshas.map((d) => d.state) as SharedCouple['doshas'],
    differences: r.comparisons.filter((c) => c.kind === 'one').slice(0, DIFFERENCES).map(({ theme, kind, more }) => ({ theme: theme.id, kind, more })),
  };
}

const isText = (t: unknown, max: number): t is string => typeof t === 'string' && t.length > 0 && t.length <= max;
/** Null unless every part is as toShared makes it. Anyone can make a link, so nothing in one is trusted. */
export function readShared(x: unknown): Shared | null {
  const one = x as Partial<Highlights> | null;
  if (one?.kind === 'one') {
    const ok = one.v === 1 && isText(one.name, NAME) && (one.moon === null || (Number.isInteger(one.moon) && one.moon! >= 0 && one.moon! < 12))
      && Array.isArray(one.themes) && one.themes.length <= STRONGEST && one.themes.every((t) => isText(t, 40));
    return ok ? one as Highlights : null;
  }
  const s = x as Partial<SharedCouple> | null;
  const isPoints = (n: unknown, max: number) => typeof n === 'number' && n >= 0 && n <= max;
  const pair = (a: unknown, ok: (v: unknown) => boolean) => Array.isArray(a) && a.length === 2 && a.every(ok);
  if (!s || s.v !== 1 || !pair(s.names, (n) => isText(n, NAME))) return null;
  if (!Array.isArray(s.points) || s.points.length !== KOOTA_IDS.length || !KOOTA_IDS.every((id, i) => isPoints(s.points![i], MAX[id]))) return null;
  if (s.unknown !== null && !(s.unknown && pair(s.unknown.who, (w) => typeof w === 'boolean') && isPoints(s.unknown.low, 36) && isPoints(s.unknown.high, 36))) return null;
  if (!Array.isArray(s.doshas) || s.doshas.length !== 3 || !s.doshas.every((d) => isText(d, 60))) return null;
  if (!Array.isArray(s.differences) || s.differences.length > DIFFERENCES
    || !s.differences.every((d) => d && isText(d.theme, 40) && d.kind === 'one' && (d.more === 0 || d.more === 1))) return null;
  return s as SharedCouple;
}
