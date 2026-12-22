/** English wording for what the engine finds. The engine returns codes, so another language only needs its own copy of this file. */
import {
  NAKSHATRAS, PLANET_NAMES, SIGNS, at, nakshatraOf, signLord, signOf,
  type Ashtakoot, type BhakootDosha, type KootaResult, type Mangal, type MangalReference, type NadiDosha,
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

/**
 * Some published Vashya tables give 0, not 1, when one Moon sign is Leo (Vanachara) and the other is Jalachara.
 * We know this only from search results and have no text for either table. See docs/sources.md.
 */
export function vashyaNote(kootas: readonly { id: KootaResult['id']; points: number }[], signs: readonly (string | undefined)[], total: number): string | null {
  const points = kootas.find((k) => k.id === 'vashya')!.points;
  if (!(signs.includes('Vanachara') && signs.includes('Jalachara'))) return null;
  const other = total - points;
  return `Tables disagree here. Some give 0, which would make the total ${other}${total >= 18 && other < 18 ? ', just below the usual minimum of 18' : ''}.`;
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
  'same-sign-different-star': 'Same Moon sign, but different birth stars.',
  'same-star-different-sign': 'Same birth star, but different Moon signs.',
};
export function nadiText(match: Ashtakoot): { fact: string; exceptions: string[] } {
  const nadi = match.kootas.find((k) => k.id === 'nadi')!;
  if (!match.nadiDosha) return { fact: `The two nadis, ${nadi.bride} and ${nadi.groom}, are different.`, exceptions: [] };
  return { fact: `Both have ${match.nadiDosha.nadi} nadi.`, exceptions: match.nadiDosha.exceptions.map((e) => NADI_EXCEPTIONS[e]) };
}

const REFERENCES: Record<MangalReference, string> = { moon: 'the Moon', venus: 'Venus' };
const MANGAL_LEVELS: Record<Mangal['level'], string> = {
  none: 'is not Manglik', cancelled: 'is Manglik, with an exception', present: 'is Manglik', unknown: 'needs a birth time for this check',
};
const list = (items: string[]): string => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items.join(''));
export function mangalText(m: Mangal): { level: string; facts: string[] } {
  const fact = m.level === 'unknown' ? 'It is counted from the ascendant.'
    : m.house === null ? 'Mars is not in the 1st, 2nd, 4th, 7th, 8th or 12th house.'
    : `Mars is in the ${ordinal(m.house)} house${m.inText ? '' : ', which most families count although our text does not list it'}.`;
  return {
    level: MANGAL_LEVELS[m.level],
    facts: [
      fact,
      ...m.exceptions.map((e) => `${e.planet === 'Mo' ? 'The waxing Moon' : PLANET_NAMES[e.planet]} ${e.how === 'conjunct' ? 'sits with' : 'aspects'} Mars, which cancels it.`),
      ...(m.wider.length ? [`Some families also count Mars ${list(m.wider.map((w) => `${ordinal(w.house)} from ${REFERENCES[w.reference]}`))}.`] : []),
    ],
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

/** The heading for one person. */
export const MANGAL_STATES: Record<Mangal['level'], string> = { none: 'Clear', cancelled: 'Cancelled', present: 'Present', unknown: 'Needs a birth time' };

/** The couple's result. When both have it, it has no effect. */
export function mangalPair([a, b]: [Mangal, Mangal]): string {
  if (a.level === 'unknown' || b.level === 'unknown') return 'Needs both birth times';
  if (a.level === 'present' && b.level === 'present') return 'Balanced, both have it';
  if (a.level === 'present' || b.level === 'present') return 'One-sided';
  return a.level === 'none' && b.level === 'none' ? 'Clear' : 'Cancelled';
}

const NARADA = 'https://www.wisdomlib.org/hinduism/book/narada-purana-english/d/doc1597834.html';
/** Only texts we have opened and found the rule in. See docs/sources.md. */
export const DOSHA_SOURCES = {
  Mangal: { text: 'Brihat Parashara Hora Shastra 80.47–49, and common practice for the 1st and 2nd houses', url: 'https://archive.org/details/ParasharaHoraSastra' },
  Nadi: { text: 'Narada Purana I.56.497–498 and 509–510', url: NARADA },
  Bhakoot: { text: 'Narada Purana I.56.503–504', url: NARADA },
};
export const KOOTA_SOURCE = {
  before: 'Varna, Yoni, Graha Maitri, Gana, Bhakoot and Nadi are described in the ', name: 'Narada Purana I.56.499–510', url: NARADA,
  after: '. We have not yet found a text we can open for Vashya, Tara or the points.',
};
