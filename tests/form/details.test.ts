import { describe, expect, it } from 'vitest';
import { CITY_NAMES, findCity } from '../../src/content/cities.ts';
import { EMPTY, check, latestAdultBirth, timeZones } from '../../src/form/details.ts';

const good = { ...EMPTY, date: '1996-03-14', time: '07:25', place: 'Jaipur' };
const errors = (change: object, on = '2026-12-22') => { const r = check({ ...good, ...change }, 'Bride', on); return 'errors' in r ? Object.keys(r.errors) : []; };

describe('birth details', () => {
  it('turns a filled form into a person', () => {
    expect(check(good, 'Bride')).toEqual({ person: { name: 'Bride', date: '1996-03-14', time: '07:25', latitude: 26.91, longitude: 75.79, timeZone: 'Asia/Kolkata' } });
    expect(check({ ...good, name: ' Asha ', timeUnknown: true }, 'Bride')).toMatchObject({ person: { name: 'Asha', time: null } });
  });
  it('allows someone on their 18th birthday, not the day before', () => {
    expect(errors({ date: '2008-12-22' })).toEqual([]);
    expect(errors({ date: '2008-12-23' })).toEqual(['date']);
    expect(latestAdultBirth('2028-02-29')).toBe('2010-02-29');
    expect(errors({ date: '2010-02-28' }, '2028-02-29')).toEqual([]);
    expect(errors({ date: '2010-03-01' }, '2028-02-29')).toEqual(['date']);
  });
  it('refuses dates that do not exist', () => expect(errors({ date: '1996-02-30' })).toEqual(['date']));
  it('uses the typed position only for places it does not know', () => {
    expect(check({ ...good, latitude: '1', longitude: '1' }, 'x')).toMatchObject({ person: { latitude: 26.91 } });
    expect(check({ ...good, place: 'x', latitude: '−33.9', longitude: ' 18.4 ', timeZone: 'Africa/Johannesburg' }, 'x')).toMatchObject({ person: { latitude: -33.9, longitude: 18.4, timeZone: 'Africa/Johannesburg' } });
    expect(errors({ place: 'x', latitude: '', longitude: '' })).toEqual(['latitude', 'longitude']);
    expect(errors({ place: 'x', latitude: '26.9N', longitude: '75' })).toEqual(['latitude']);
  });
});

describe('cities', () => {
  it('finds a city by its old or new name, in any case', () => {
    expect(findCity(' bangalore ')).toBe(findCity('Bengaluru'));
    expect(findCity('Atlantis')).toBeUndefined();
  });
  it('gives every suggestion a usable position and time zone', () => {
    const zones = new Set(timeZones());
    for (const name of CITY_NAMES) {
      const city = findCity(name)!;
      expect(Math.abs(city.latitude), name).toBeLessThanOrEqual(66);
      expect(Number.isFinite(city.longitude), name).toBe(true);
      expect(() => new Intl.DateTimeFormat('en', { timeZone: city.timeZone }), name).not.toThrow();
    }
    expect(zones.has('Asia/Kolkata')).toBe(true);
  });
});
