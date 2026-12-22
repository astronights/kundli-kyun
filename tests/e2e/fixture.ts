/** Invented rules for browser tests. The real ones are private and never needed here. */
import { castChart } from '../../src/engine/index.ts';
import { calibrate } from '../../src/rules/calibrate.ts';
import { requiredTexts } from '../../src/rules/texts.ts';
import type { RuleBook, RulesResponse } from '../../src/rules/types.ts';

const themes = ['alpha', 'beta'].map((id) => ({ id, name: `Theme ${id}`, high: `${id} high`, mid: `${id} mid`, low: `${id} low` }));
const book: RuleBook = {
  themes,
  rules: [
    { id: 'alpha.moon', theme: 'alpha', when: { planet: ['Mo'], inSignType: 'dual' }, points: 2, because: 'The Moon is in {sign}', source: null, status: 'unverified', reviewedBy: null },
    { id: 'alpha.other', theme: 'alpha', when: { not: { planet: ['Mo'], inSignType: 'dual' } }, points: -1, because: 'The Moon is in another sign', source: null, status: 'unverified', reviewedBy: null },
    { id: 'beta.lord', theme: 'beta', when: { lordOf: 1, inHouse: [1, 2, 3, 4, 5, 6] }, points: 1, because: 'The 1st lord, {planet}, is in the {house} house', source: { text: 'Invented Text', chapter: '1.2' }, status: 'sourced', reviewedBy: null },
  ],
  texts: Object.fromEntries(requiredTexts(themes).map((k) => [k, k.endsWith('.one') ? '{A} more than {B}' : `text ${k}`])),
};
export const RULES: RulesResponse = { ...book, calibration: calibrate(book, 100) };

/** A birth day in India on which the Moon keeps one star and sign, or does not. */
export function moonDay(changes: boolean): string {
  for (let day = 1; day <= 28; day++) {
    const date = `1995-06-${String(day).padStart(2, '0')}`;
    const { moonDay: m } = castChart({ date, time: null, latitude: 0, longitude: 0, timeZone: 'Asia/Kolkata' });
    if ((m!.nakshatras[0] !== m!.nakshatras[1] || m!.signs[0] !== m!.signs[1]) === changes) return date;
  }
  throw new Error('No such day');
}
