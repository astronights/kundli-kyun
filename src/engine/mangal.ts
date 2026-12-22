import { aspectsPlanet, conjunct, type Chart } from './chart.ts';
import { countSigns, type Planet } from './zodiac.ts';

/** Brihat Parashara Hora Shastra 80.47: Mars in one of these from the ascendant. */
const MANGAL_HOUSES = [4, 7, 8, 12];
/** Many families also count these, and count from the Moon and Venus too. No text has been found for this wider list. */
const WIDER_HOUSES = [1, 2, ...MANGAL_HOUSES];

export type MangalReference = 'ascendant' | 'moon' | 'venus';
/** A benefic sitting with Mars or aspecting it, which cancels the dosha in the same verse. */
export interface MangalException { planet: Planet; how: 'conjunct' | 'aspect' }

export interface Mangal {
  /** 'unknown' without a birth time, because the verse counts from the ascendant. */
  level: 'none' | 'cancelled' | 'present' | 'unknown';
  /** The house of Mars from the ascendant, when it is one that counts. */
  house: number | null;
  exceptions: MangalException[];
  /** Placements only the wider tradition counts. They do not change the level. */
  wider: { reference: MangalReference; house: number }[];
}

/** The benefics of chapter 3, verse 11: a waning Moon is not one, nor is Mercury when it sits with a malefic. */
function benefics(c: Chart): Planet[] {
  const malefics: Planet[] = ['Su', 'Ma', 'Sa', 'Ra', 'Ke', ...(c.waningMoon ? ['Mo' as const] : [])];
  return ['Ju', 'Ve', ...(c.waningMoon ? [] : ['Mo' as const]), ...(malefics.some((p) => conjunct(c, 'Me', p)) ? [] : ['Me' as const])];
}

export function mangalDosha(c: Chart): Mangal {
  const timeKnown = c.housesFrom === 'ascendant';
  const house = timeKnown && MANGAL_HOUSES.includes(c.house.Ma) ? c.house.Ma : null;
  const exceptions = house === null ? [] : benefics(c).flatMap((planet): MangalException[] =>
    conjunct(c, planet, 'Ma') ? [{ planet, how: 'conjunct' }] : aspectsPlanet(c, planet, 'Ma') ? [{ planet, how: 'aspect' }] : []);

  const references: [MangalReference, number][] = [['moon', c.sign.Mo], ['venus', c.sign.Ve]];
  if (timeKnown) references.unshift(['ascendant', c.firstSign]);
  const wider = references
    .map(([reference, sign]) => ({ reference, house: countSigns(sign, c.sign.Ma) }))
    .filter((w) => WIDER_HOUSES.includes(w.house) && !(w.reference === 'ascendant' && house !== null));

  return { level: !timeKnown ? 'unknown' : house === null ? 'none' : exceptions.length > 0 ? 'cancelled' : 'present', house, exceptions, wider };
}
