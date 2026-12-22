import { MakeTime } from 'astronomy-engine';
import { vimshottari, type Mahadasha } from './dasha.ts';
import { lahiriAyanamsa, moonLongitude, tropicalAscendant, tropicalLongitudes } from './positions.ts';
import { toUTC } from './time.ts';
import {
  PLANETS, countSigns, nakshatraOf, navamsaSignOf, normalizeDegrees, padaOf, signLord, signOf, type Planet, type SignLord,
} from './zodiac.ts';

export const MAX_LATITUDE = 66;

export interface BirthDetails {
  /** YYYY-MM-DD, local. */
  date: string;
  /** HH:MM, local, 24-hour. Null when the birth time is not known. */
  time: string | null;
  latitude: number;
  longitude: number;
  /** IANA name, such as Asia/Kolkata. */
  timeZone: string;
}

/** What the Moon did at the start and end of the birth day. Only given when the birth time is not known. */
export interface MoonDay { nakshatras: [number, number]; signs: [number, number] }

export interface Chart {
  utc: Date;
  ayanamsa: number;
  /** With no birth time, positions are for local noon and houses are counted from the Moon. */
  housesFrom: 'ascendant' | 'moon';
  /** Sidereal longitude, or null when the birth time is not known. */
  ascendant: number | null;
  /** Sign on the 1st house. This is the Moon sign when the birth time is not known. */
  firstSign: number;
  navamsaFirstSign: number;
  /** Sidereal longitudes in degrees. */
  longitude: Record<Planet, number>;
  sign: Record<Planet, number>;
  /** 1 to 12, whole-sign. */
  house: Record<Planet, number>;
  navamsaSign: Record<Planet, number>;
  nakshatra: number;
  pada: number;
  waningMoon: boolean;
  dashas: Mahadasha[];
  moonDay: MoonDay | null;
}

const mapPlanets = <T>(f: (p: Planet) => T): Record<Planet, T> =>
  Object.fromEntries(PLANETS.map((p) => [p, f(p)])) as Record<Planet, T>;

export function castChart(birth: BirthDetails): Chart {
  const { latitude, longitude: east, timeZone, date, time } = birth;
  if (!(Math.abs(latitude) <= MAX_LATITUDE)) throw new RangeError(`Latitudes beyond ${MAX_LATITUDE}° are not supported`);
  if (!(Math.abs(east) <= 180)) throw new RangeError('Longitude must be between -180° and 180°');

  const utc = toUTC(date, time ?? '12:00', timeZone);
  const t = MakeTime(utc);
  const ayanamsa = lahiriAyanamsa(t);
  const tropical = tropicalLongitudes(t);
  const longitude = mapPlanets((p) => normalizeDegrees(tropical[p] - ayanamsa));
  const sign = mapPlanets((p) => signOf(longitude[p]));
  const navamsaSign = mapPlanets((p) => navamsaSignOf(longitude[p]));
  const ascendant = time === null ? null : normalizeDegrees(tropicalAscendant(t, latitude, east) - ayanamsa);
  const firstSign = ascendant === null ? sign.Mo : signOf(ascendant);

  return {
    utc,
    ayanamsa,
    housesFrom: ascendant === null ? 'moon' : 'ascendant',
    ascendant,
    firstSign,
    navamsaFirstSign: ascendant === null ? navamsaSign.Mo : navamsaSignOf(ascendant),
    longitude,
    sign,
    house: mapPlanets((p) => countSigns(firstSign, sign[p])),
    navamsaSign,
    nakshatra: nakshatraOf(longitude.Mo),
    pada: padaOf(longitude.Mo),
    waningMoon: normalizeDegrees(longitude.Mo - longitude.Su) > 180,
    dashas: vimshottari(longitude.Mo, utc),
    moonDay: time === null ? moonDay(date, timeZone) : null,
  };
}

function moonDay(date: string, timeZone: string): MoonDay {
  const moonAt = (clock: string): number => {
    const t = MakeTime(toUTC(date, clock, timeZone));
    return normalizeDegrees(moonLongitude(t) - lahiriAyanamsa(t));
  };
  const start = moonAt('00:00');
  const end = moonAt('23:59');
  return { nakshatras: [nakshatraOf(start), nakshatraOf(end)], signs: [signOf(start), signOf(end)] };
}

/** Sidereal Moon longitudes every 15 minutes through a birth day, for when the birth time is not known. */
export function moonThroughDay({ date, timeZone }: Pick<BirthDetails, 'date' | 'timeZone'>): number[] {
  return Array.from({ length: 96 }, (_, i) => {
    const clock = `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`;
    const t = MakeTime(toUTC(date, clock, timeZone));
    return normalizeDegrees(moonLongitude(t) - lahiriAyanamsa(t));
  });
}

export const signOnHouse = (c: Chart, house: number): number => (c.firstSign + house - 1) % 12;
export const lordOfHouse = (c: Chart, house: number): SignLord => signLord(signOnHouse(c, house));
/** The house that the lord of `house` sits in. */
export const houseOfLord = (c: Chart, house: number): number => c.house[lordOfHouse(c, house)];
export const planetsInHouse = (c: Chart, house: number): Planet[] => PLANETS.filter((p) => c.house[p] === house);
/** Two different planets in the same sign. */
export const conjunct = (c: Chart, a: Planet, b: Planet): boolean => a !== b && c.sign[a] === c.sign[b];

/** Every planet but Rahu and Ketu aspects the 7th sign from itself; Mars, Jupiter and Saturn have two more each. */
const EXTRA_ASPECTS: Partial<Record<Planet, readonly number[]>> = { Ma: [4, 8], Ju: [5, 9], Sa: [3, 10] };
function aspectsSign(c: Chart, planet: Planet, sign: number): boolean {
  if (planet === 'Ra' || planet === 'Ke') return false;
  const distance = countSigns(c.sign[planet], sign);
  return distance === 7 || (EXTRA_ASPECTS[planet]?.includes(distance) ?? false);
}
export const aspectsHouse = (c: Chart, planet: Planet, house: number): boolean => aspectsSign(c, planet, signOnHouse(c, house));
export const aspectsPlanet = (c: Chart, planet: Planet, target: Planet): boolean => aspectsSign(c, planet, c.sign[target]);
/** Sits in the house or aspects it. */
export const influencesHouse = (c: Chart, planet: Planet, house: number): boolean =>
  c.house[planet] === house || aspectsHouse(c, planet, house);
