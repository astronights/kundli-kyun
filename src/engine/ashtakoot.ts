/**
 * The 36-point Ashtakoot score. It depends only on the two Moon longitudes.
 *
 * The tables are carried over from the prototype. docs/sources.md says which of
 * them a text supports; no text has been found for the points. Gana is the one table where
 * swapping bride and groom changes a value; Varna also depends on the order.
 */
import { at, countSigns, mod, nakshatraOf, normalizeDegrees, signLord, signOf, type SignLord } from './zodiac.ts';

export const VARNAS = ['Shudra', 'Vaishya', 'Kshatriya', 'Brahmin'] as const;
export const VASHYAS = ['Chatushpada', 'Manava', 'Jalachara', 'Vanachara', 'Keeta'] as const;
export const YONIS = ['Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat', 'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion'] as const;
export const GANAS = ['Deva', 'Manushya', 'Rakshasa'] as const;
export const NADIS = ['Adi', 'Madhya', 'Antya'] as const;
export type Varna = (typeof VARNAS)[number];
export type Vashya = (typeof VASHYAS)[number];
export type Yoni = (typeof YONIS)[number];
export type Gana = (typeof GANAS)[number];
export type Nadi = (typeof NADIS)[number];

/** By Moon sign, as an index into VARNAS. */
const VARNA_OF_SIGN = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
/** By Moon sign, as an index into VASHYAS. Sagittarius and Capricorn change halfway: see vashyaOf. */
const VASHYA_OF_SIGN = [0, 0, 1, 2, 3, 1, 1, 4, 1, 0, 1, 2];
/** By birth star, as an index into YONIS. */
const YONI_OF_STAR = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
/** By birth star: D Deva, M Manushya, R Rakshasa. */
const GANA_OF_STAR = 'DMRMDMDDRRMMDRDRDRRMMDRRMMD';
/** By birth star, as an index into NADIS. */
const NADI_OF_STAR = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0, 0, 1, 2];

const VASHYA_POINTS = [
  [2, 1, 1, 0, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];
export const YONI_POINTS: readonly (readonly number[])[] = [
  '42232221013321', '24332222312320', '23421213312031', '33242111122202', '22124212210211', '22212402213321', '22111042222212',
  '12312224303221', '03312223412221', '11121120141121', '32220323214221', '33022322212432', '22301212222342', '10121121111224',
].map((row) => [...row].map(Number));
/** [bride][groom], in GANAS order. */
const GANA_POINTS = [
  [6, 5, 1],
  [6, 6, 0],
  [1, 0, 6],
];

export type Relation = 'friend' | 'neutral' | 'enemy';
/** Natural friendships, from the row planet's side. Anything not listed is neutral. */
const FRIENDS: Record<SignLord, readonly SignLord[]> = {
  Su: ['Mo', 'Ma', 'Ju'], Mo: ['Su', 'Me'], Ma: ['Su', 'Mo', 'Ju'], Me: ['Su', 'Ve'], Ju: ['Su', 'Mo', 'Ma'], Ve: ['Me', 'Sa'], Sa: ['Me', 'Ve'],
};
const ENEMIES: Record<SignLord, readonly SignLord[]> = {
  Su: ['Ve', 'Sa'], Mo: [], Ma: ['Me'], Me: ['Mo'], Ju: ['Me', 'Ve'], Ve: ['Su', 'Mo'], Sa: ['Su', 'Mo', 'Ma'],
};
/** How `from` regards `to`. This need not be mutual. */
export const relation = (from: SignLord, to: SignLord): Relation =>
  FRIENDS[from].includes(to) ? 'friend' : ENEMIES[from].includes(to) ? 'enemy' : 'neutral';

export const varnaOf = (sign: number): Varna => at(VARNAS, at(VARNA_OF_SIGN, sign));
export function vashyaOf(moonLongitude: number): Vashya {
  const sign = signOf(moonLongitude);
  const secondHalf = normalizeDegrees(moonLongitude) % 30 >= 15;
  if (sign === 8 && secondHalf) return 'Chatushpada';
  if (sign === 9 && secondHalf) return 'Jalachara';
  return at(VASHYAS, at(VASHYA_OF_SIGN, sign));
}
export const yoniOf = (star: number): Yoni => at(YONIS, at(YONI_OF_STAR, star));
export const ganaOf = (star: number): Gana => at(GANAS, 'DMR'.indexOf(GANA_OF_STAR.charAt(star)));
export const nadiOf = (star: number): Nadi => at(NADIS, at(NADI_OF_STAR, star));

export const varnaPoints = (bride: Varna, groom: Varna): number => (VARNAS.indexOf(groom) >= VARNAS.indexOf(bride) ? 1 : 0);
export const vashyaPoints = (bride: Vashya, groom: Vashya): number => at(at(VASHYA_POINTS, VASHYAS.indexOf(bride)), VASHYAS.indexOf(groom));
/** Counts each star from the other, in nines. The 3rd, 5th and 7th are unfavourable; each good direction earns 1.5. */
export function taraPoints(brideStar: number, groomStar: number): number {
  const half = (from: number, to: number): number => ([3, 5, 7].includes((mod(to - from, 27) % 9) + 1) ? 0 : 1.5);
  return half(brideStar, groomStar) + half(groomStar, brideStar);
}
export const yoniPoints = (bride: Yoni, groom: Yoni): number => at(at(YONI_POINTS, YONIS.indexOf(bride)), YONIS.indexOf(groom));
export function maitriPoints(a: SignLord, b: SignLord): number {
  if (a === b) return 5;
  const pair = [relation(a, b), relation(b, a)];
  const count = (r: Relation): number => pair.filter((x) => x === r).length;
  if (count('enemy') === 0) return 3 + count('friend');
  return count('friend') === 1 ? 1 : count('neutral') === 1 ? 0.5 : 0;
}
export const ganaPoints = (bride: Gana, groom: Gana): number => at(at(GANA_POINTS, GANAS.indexOf(bride)), GANAS.indexOf(groom));
/** `distance` counts from the bride's Moon sign to the groom's, 1 to 12. */
export const bhakootPoints = (distance: number): number => ([1, 3, 4, 7, 10, 11].includes(distance) ? 7 : 0);
export const nadiPoints = (bride: Nadi, groom: Nadi): number => (bride === groom ? 0 : 8);

interface Koota<Id extends string, Value> { id: Id; max: number; points: number; bride: Value; groom: Value }
export type KootaResult =
  | Koota<'varna', Varna>
  | Koota<'vashya', Vashya>
  /** Birth stars, 0 to 26. */
  | Koota<'tara', number>
  | Koota<'yoni', Yoni>
  /** Rulers of the Moon signs. */
  | Koota<'maitri', SignLord>
  | Koota<'gana', Gana>
  /** Moon signs, 0 to 11. */
  | Koota<'bhakoot', number>
  | Koota<'nadi', Nadi>;

export interface BhakootDosha {
  /** The two Moon signs are this far apart, counted both ways. */
  axis: '2/12' | '5/9' | '6/8';
  /** Narada Purana I.56.504. They never apply to 6/8. */
  exceptions: ('same-lord' | 'mutual-friends')[];
}
export interface NadiDosha {
  nadi: Nadi;
  /** Narada Purana I.56.497-498. The same star in the same sign is never excused, whatever the quarter. */
  exceptions: ('same-sign-different-star' | 'same-star-different-sign')[];
}
export interface Ashtakoot {
  kootas: KootaResult[];
  /** Out of 36. */
  total: number;
  bhakootDosha: BhakootDosha | null;
  nadiDosha: NadiDosha | null;
}

/** Lowest and highest total over every pairing of possible Moon positions. */
export function scoreRange(brideMoons: readonly number[], groomMoons: readonly number[]): { low: number; high: number } {
  const totals = brideMoons.flatMap((b) => groomMoons.map((g) => ashtakoot(b, g).total));
  return { low: Math.min(...totals), high: Math.max(...totals) };
}

/** Sidereal Moon longitudes in degrees, bride first. */
export function ashtakoot(brideMoon: number, groomMoon: number): Ashtakoot {
  const person = (moon: number) => {
    const sign = signOf(moon);
    const star = nakshatraOf(moon);
    return { sign, star, lord: signLord(sign), varna: varnaOf(sign), vashya: vashyaOf(moon), yoni: yoniOf(star), gana: ganaOf(star), nadi: nadiOf(star) };
  };
  const b = person(brideMoon);
  const g = person(groomMoon);
  const distance = countSigns(b.sign, g.sign);

  const kootas: KootaResult[] = [
    { id: 'varna', max: 1, points: varnaPoints(b.varna, g.varna), bride: b.varna, groom: g.varna },
    { id: 'vashya', max: 2, points: vashyaPoints(b.vashya, g.vashya), bride: b.vashya, groom: g.vashya },
    { id: 'tara', max: 3, points: taraPoints(b.star, g.star), bride: b.star, groom: g.star },
    { id: 'yoni', max: 4, points: yoniPoints(b.yoni, g.yoni), bride: b.yoni, groom: g.yoni },
    { id: 'maitri', max: 5, points: maitriPoints(b.lord, g.lord), bride: b.lord, groom: g.lord },
    { id: 'gana', max: 6, points: ganaPoints(b.gana, g.gana), bride: b.gana, groom: g.gana },
    { id: 'bhakoot', max: 7, points: bhakootPoints(distance), bride: b.sign, groom: g.sign },
    { id: 'nadi', max: 8, points: nadiPoints(b.nadi, g.nadi), bride: b.nadi, groom: g.nadi },
  ];

  let bhakootDosha: BhakootDosha | null = null;
  if (bhakootPoints(distance) === 0) {
    const mutual = relation(b.lord, g.lord) === 'friend' && relation(g.lord, b.lord) === 'friend';
    const axis = distance === 2 || distance === 12 ? '2/12' : distance === 5 || distance === 9 ? '5/9' : '6/8';
    bhakootDosha = {
      axis,
      exceptions: axis === '6/8' ? [] : b.lord === g.lord ? ['same-lord'] : mutual ? ['mutual-friends'] : [],
    };
  }

  let nadiDosha: NadiDosha | null = null;
  if (b.nadi === g.nadi) {
    const exceptions: NadiDosha['exceptions'] = [];
    if (b.sign === g.sign && b.star !== g.star) exceptions.push('same-sign-different-star');
    if (b.star === g.star && b.sign !== g.sign) exceptions.push('same-star-different-sign');
    nadiDosha = { nadi: b.nadi, exceptions };
  }

  return { kootas, total: kootas.reduce((sum, k) => sum + k.points, 0), bhakootDosha, nadiDosha };
}
