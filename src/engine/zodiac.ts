/** Names, numbering and arithmetic of the zodiac. Everything here counts from 0 unless it says otherwise. */

export const PLANETS = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa', 'Ra', 'Ke'] as const;
export type Planet = (typeof PLANETS)[number];
/** The seven planets that rule signs. Rahu and Ketu rule none. */
export type SignLord = Exclude<Planet, 'Ra' | 'Ke'>;

export const PLANET_NAMES: Record<Planet, string> = {
  Su: 'Sun', Mo: 'Moon', Ma: 'Mars', Me: 'Mercury', Ju: 'Jupiter', Ve: 'Venus', Sa: 'Saturn', Ra: 'Rahu', Ke: 'Ketu',
};

export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] as const;
export const RASHIS = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'] as const;

export const NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
  'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
] as const;

/** Ruler of each sign, Aries first. */
export const SIGN_LORDS: readonly SignLord[] = ['Ma', 'Ve', 'Me', 'Mo', 'Su', 'Me', 'Ve', 'Ma', 'Ju', 'Sa', 'Sa', 'Ju'];

/** Sign of exaltation. The sign opposite is the sign of debilitation. */
const EXALTATION: Partial<Record<Planet, number>> = { Su: 0, Mo: 1, Ma: 9, Me: 5, Ju: 3, Ve: 11, Sa: 6 };

export type Dignity = 'exalted' | 'debilitated' | 'own-sign';

/** Exaltation wins over own sign, so Mercury in Virgo is exalted. */
export function dignity(planet: Planet, sign: number): Dignity | null {
  const exalted = EXALTATION[planet];
  if (exalted === sign) return 'exalted';
  if (exalted === (sign + 6) % 12) return 'debilitated';
  return signLord(sign) === planet ? 'own-sign' : null;
}

/** Remainder that is never negative. */
export const mod = (a: number, b: number): number => ((a % b) + b) % b;
export const normalizeDegrees = (x: number): number => mod(x, 360);

/** Array lookup that throws instead of returning undefined. */
export function at<T>(table: readonly T[], index: number): T {
  const value = table[index];
  if (value === undefined) throw new RangeError(`No table entry at index ${index}`);
  return value;
}

export const signLord = (sign: number): SignLord => at(SIGN_LORDS, sign);
/** Sign, 0 (Aries) to 11 (Pisces). */
export const signOf = (longitude: number): number => Math.floor(normalizeDegrees(longitude) / 30);
/** Birth star, 0 (Ashwini) to 26 (Revati). */
export const nakshatraOf = (longitude: number): number => Math.floor((normalizeDegrees(longitude) * 27) / 360);
/** Quarter of the birth star, 1 to 4. */
export const padaOf = (longitude: number): number => (Math.floor((normalizeDegrees(longitude) * 108) / 360) % 4) + 1;
/** Sign in the navamsa (D9) chart, 0 to 11. */
export const navamsaSignOf = (longitude: number): number => Math.floor((normalizeDegrees(longitude) * 108) / 360) % 12;
/** Counts signs the Indian way: from a sign to itself is 1, to the next is 2. */
export const countSigns = (from: number, to: number): number => mod(to - from, 12) + 1;
