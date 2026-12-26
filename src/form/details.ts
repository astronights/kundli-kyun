import type { Place } from '../places/search.ts';
import type { Person } from '../content/sample.ts';
import { MAX_LATITUDE } from '../engine/index.ts';

/** Exactly what was typed, so the form can be filled in again. */
export interface Details {
  name: string; date: string; time: string; timeUnknown: boolean; place: string;
  /** True once the place was chosen from the list, which also fills in the three below. Otherwise they are typed. */
  listed: boolean;
  latitude: string; longitude: string; timeZone: string;
}
export type Field = keyof Details;
export type Errors = Partial<Record<Field, string>>;

export const EMPTY: Details = { name: '', date: '', time: '', timeUnknown: false, place: '', listed: false, latitude: '', longitude: '', timeZone: 'Asia/Kolkata' };
export const EARLIEST = '1900-01-01';
const ADULT = 18;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = (): string => iso(new Date());
/** Someone born on this date turned 18 on `on`. */
export const latestAdultBirth = (on: string): string => `${String(Number(on.slice(0, 4)) - ADULT).padStart(4, '0')}${on.slice(4)}`;

/** Used when the name of the one person is left empty. */
export const ME = 'This kundli';

/** What choosing a place from the list fills in. */
export const fromPlace = (p: Place): Partial<Details> => ({ place: p.label, listed: true, latitude: String(p.latitude), longitude: String(p.longitude), timeZone: p.timeZone });

export const isAdult = (birthDate: string, on = today()): boolean => birthDate <= latestAdultBirth(on);

/** A plain decimal number within ±limit, or null. */
function coordinate(typed: string, limit: number): number | null {
  const value = /^\s*[-+−]?\d+(\.\d+)?\s*$/.test(typed) ? Number(typed.replace('−', '-')) : NaN;
  return Math.abs(value) <= limit ? value : null;
}
const isDate = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);

export function check(d: Details, fallbackName: string, on = today(), adults = true): { person: Person } | { errors: Errors } {
  const errors: Errors = {};
  if (!d.date) errors.date = 'Add the birth date.';
  else if (!isDate(d.date)) errors.date = 'This date does not exist. Check the day and month.';
  else if (d.date < EARLIEST) errors.date = 'Dates before 1900 are not supported.';
  else if (d.date > on) errors.date = 'This date is in the future.';
  else if (adults && d.date > latestAdultBirth(on)) errors.date = 'Matching is for adults. Both people must be 18 or older.';

  if (!d.timeUnknown && !/^([01]\d|2[0-3]):[0-5]\d/.test(d.time)) errors.time = 'Add the birth time, or tick “Birth time not known”.';

  const latitude = coordinate(d.latitude, 90);
  const longitude = coordinate(d.longitude, 180);
  if (!d.place.trim()) errors.place = 'Add the birth place.';
  else if (!d.listed && !d.latitude.trim() && !d.longitude.trim()) errors.place = 'Choose a place from the list, or enter its position below.';
  else {
    if (latitude === null) errors.latitude = 'Enter the latitude as a number, such as 26.91. Use a minus sign for south.';
    // The latitude box is hidden for a listed place, so the message goes on the place instead.
    else if (Math.abs(latitude) > MAX_LATITUDE) errors[d.listed ? 'place' : 'latitude'] = `Places beyond ${MAX_LATITUDE}° north or south are not supported. Houses cannot be worked out reliably there.`;
    if (longitude === null) errors.longitude = 'Enter the longitude as a number, such as 75.79. Use a minus sign for west.';
  }
  if (Object.keys(errors).length || latitude === null || longitude === null) return { errors };
  return {
    person: {
      name: d.name.trim() || fallbackName, date: d.date, time: d.timeUnknown ? null : d.time.slice(0, 5),
      place: d.place.trim(), latitude, longitude, timeZone: d.timeZone,
    },
  };
}

/** Every zone this browser knows, always including the current name for India's. */
export function timeZones(): string[] {
  const known = Intl.supportedValuesOf('timeZone').filter((z) => z !== 'Asia/Calcutta' && z !== 'Asia/Kolkata');
  return [...known, 'Asia/Kolkata'].sort();
}
