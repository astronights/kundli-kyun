import { aspectsPlanet, conjunct, type Chart } from './chart.ts';
import { countSigns, dignity } from './zodiac.ts';

/** Mars in any of these, counted from the ascendant, Moon or Venus, makes a person Manglik. */
const MANGAL_HOUSES = [1, 2, 4, 7, 8, 12];

export type MangalReference = 'ascendant' | 'moon' | 'venus';
export type MangalException =
  | 'mars-exalted'
  | 'mars-own-sign'
  | 'jupiter-conjunct-mars'
  | 'jupiter-aspects-mars'
  | 'mars-in-jupiter-sign'
  /** Cancer or Leo ascendant, for which Mars is a benefic. */
  | 'mars-benefic-for-ascendant';

export interface Mangal {
  from: { reference: MangalReference; house: number }[];
  exceptions: MangalException[];
  /** Found from the ascendant, or from the Moon when the birth time is not known. */
  fromMainReference: boolean;
  level: 'none' | 'mild' | 'cancelled' | 'present';
}

export function mangalDosha(c: Chart): Mangal {
  const timeKnown = c.housesFrom === 'ascendant';
  const references: [MangalReference, number][] = [['moon', c.sign.Mo], ['venus', c.sign.Ve]];
  if (timeKnown) references.unshift(['ascendant', c.firstSign]);
  const from = references
    .map(([reference, sign]) => ({ reference, house: countSigns(sign, c.sign.Ma) }))
    .filter(({ house }) => MANGAL_HOUSES.includes(house));

  const exceptions: MangalException[] = [];
  if (from.length > 0) {
    const strength = dignity('Ma', c.sign.Ma);
    if (strength === 'exalted') exceptions.push('mars-exalted');
    if (strength === 'own-sign') exceptions.push('mars-own-sign');
    if (conjunct(c, 'Ju', 'Ma')) exceptions.push('jupiter-conjunct-mars');
    else if (aspectsPlanet(c, 'Ju', 'Ma')) exceptions.push('jupiter-aspects-mars');
    if (c.sign.Ma === 8 || c.sign.Ma === 11) exceptions.push('mars-in-jupiter-sign');
    if (timeKnown && (c.firstSign === 3 || c.firstSign === 4)) exceptions.push('mars-benefic-for-ascendant');
  }

  const main: MangalReference = timeKnown ? 'ascendant' : 'moon';
  const fromMainReference = from.some((f) => f.reference === main);
  const level = from.length === 0 ? 'none' : exceptions.length > 0 ? 'cancelled' : fromMainReference ? 'present' : 'mild';
  return { from, exceptions, fromMainReference, level };
}
