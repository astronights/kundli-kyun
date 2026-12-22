/** English wording for what the engine finds. The engine returns codes, so another language only needs its own copy of this file. */
import {
  NAKSHATRAS, PLANET_NAMES, SIGNS, at, nakshatraOf, signLord, signOf,
  type Ashtakoot, type BhakootDosha, type Chart, type KootaResult, type Mangal, type MangalException, type MangalReference, type NadiDosha,
} from '../engine/index.ts';
import { ordinal } from '../rules/evaluate.ts';

export const KOOTA_NAMES: Record<KootaResult['id'], string> = {
  varna: 'Varna', vashya: 'Vashya', tara: 'Tara', yoni: 'Yoni', maitri: 'Graha Maitri', gana: 'Gana', bhakoot: 'Bhakoot', nadi: 'Nadi',
};

/** What the bride and groom each have for a koota, in words. */
export function kootaValues(k: KootaResult): [string, string] {
  if (k.id === 'tara') return [at(NAKSHATRAS, k.bride), at(NAKSHATRAS, k.groom)];
  if (k.id === 'bhakoot') return [at(SIGNS, k.bride), at(SIGNS, k.groom)];
  if (k.id === 'maitri') return [PLANET_NAMES[k.bride], PLANET_NAMES[k.groom]];
  return [k.bride, k.groom];
}

export function verdict(total: number): string {
  if (total >= 33) return 'An exceptionally high traditional score.';
  if (total >= 25) return 'A strong match by the traditional score.';
  if (total >= 18) return 'Above 18, the usual minimum for a match.';
  return 'Below 18, the usual minimum. The list shows where points were lost.';
}

const AXIS: Record<BhakootDosha['axis'], string> = { '2/12': '2nd and 12th', '5/9': '5th and 9th', '6/8': '6th and 8th' };
export function bhakootText(match: Ashtakoot): { fact: string; exceptions: string[] } {
  const signs = match.kootas.find((k) => k.id === 'bhakoot')!;
  const lords = [PLANET_NAMES[signLord(signs.bride)], PLANET_NAMES[signLord(signs.groom)]];
  const dosha = match.bhakootDosha;
  if (!dosha) return { fact: `The Moon signs, ${at(SIGNS, signs.bride)} and ${at(SIGNS, signs.groom)}, sit at a favourable distance.`, exceptions: [] };
  const exceptions = { 'same-lord': `Both Moon signs are ruled by ${lords[0]}.`, 'mutual-friends': `The Moon-sign rulers, ${lords[0]} and ${lords[1]}, are friends.` };
  return { fact: `The Moon signs fall ${AXIS[dosha.axis]} from each other.`, exceptions: dosha.exceptions.map((e) => exceptions[e]) };
}

const NADI_EXCEPTIONS: Record<NadiDosha['exceptions'][number], string> = {
  'same-star-different-pada': 'Same birth star, but different quarters of it.',
  'same-sign-different-star': 'Same Moon sign, but different birth stars.',
  'same-star-different-sign': 'Same birth star, but different Moon signs.',
};
export function nadiText(match: Ashtakoot): { fact: string; exceptions: string[] } {
  const nadi = match.kootas.find((k) => k.id === 'nadi')!;
  if (!match.nadiDosha) return { fact: `The two nadis, ${nadi.bride} and ${nadi.groom}, are different.`, exceptions: [] };
  return { fact: `Both have ${match.nadiDosha.nadi} nadi.`, exceptions: match.nadiDosha.exceptions.map((e) => NADI_EXCEPTIONS[e]) };
}

const REFERENCES: Record<MangalReference, string> = { ascendant: 'the ascendant', moon: 'the Moon', venus: 'Venus' };
const MANGAL_LEVELS: Record<Mangal['level'], string> = {
  none: 'not Manglik', mild: 'mildly Manglik', cancelled: 'Manglik, with an exception', present: 'Manglik',
};
export function mangalText(c: Chart, m: Mangal): { level: string; fact: string; exceptions: string[] } {
  const exceptions: Record<MangalException, string> = {
    'mars-exalted': `Mars is exalted in ${at(SIGNS, c.sign.Ma)}.`,
    'mars-own-sign': `Mars is in its own sign, ${at(SIGNS, c.sign.Ma)}.`,
    'jupiter-conjunct-mars': 'Jupiter sits with Mars.',
    'jupiter-aspects-mars': 'Jupiter aspects Mars.',
    'mars-in-jupiter-sign': `Mars is in ${at(SIGNS, c.sign.Ma)}, a sign of Jupiter.`,
    'mars-benefic-for-ascendant': `Mars is a benefic for a ${at(SIGNS, c.firstSign)} ascendant.`,
  };
  const places = m.from.map((f) => `${ordinal(f.house)} from ${REFERENCES[f.reference]}`);
  const list = places.length > 1 ? `${places.slice(0, -1).join(', ')} and ${places.at(-1)}` : places[0];
  return {
    level: MANGAL_LEVELS[m.level],
    fact: list ? `Mars is ${list}.` : 'Mars is outside the Mangal houses from every reference point.',
    exceptions: m.exceptions.map((e) => exceptions[e]),
  };
}
/** What an unknown birth time leaves open for one person. */
export function unknownTimeText(moons: readonly number[]): string {
  const names = (all: number[], table: readonly string[]) => [...new Set(all)].map((i) => at(table, i)).join(' to ');
  const stars = moons.map(nakshatraOf);
  const signs = moons.map(signOf);
  const changed = [
    ...(new Set(stars).size > 1 ? [`birth star (${names(stars, NAKSHATRAS)})`] : []),
    ...(new Set(signs).size > 1 ? [`Moon sign (${names(signs, SIGNS)})`] : []),
  ];
  return changed.length ? `The ${changed.join(' and ')} changed that day.` : 'The birth star and Moon sign stayed the same all day.';
}

/** The couple's result, from the main reference point of each. */
export function mangalPair([a, b]: [Mangal, Mangal]): string {
  if (a.fromMainReference && b.fromMainReference) return 'Balanced, both have it';
  if (a.level === 'present' || b.level === 'present') return 'One-sided';
  return a.level === 'none' && b.level === 'none' ? 'Clear' : 'Minor or cancelled';
}
