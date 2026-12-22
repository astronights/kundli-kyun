import { describe, expect, it } from 'vitest';
import { EMPTY, check, latestAdultBirth } from '../../src/form/details.ts';

const good = { ...EMPTY, date: '1996-03-14', time: '07:25', place: 'Jaipur, Rajasthan, India', listed: true, latitude: '26.91', longitude: '75.79' };
const errors = (change: object, on = '2026-12-22') => { const r = check({ ...good, ...change }, 'Bride', on); return 'errors' in r ? Object.keys(r.errors) : []; };

describe('birth details', () => {
  it('turns a filled form into a person', () => {
    expect(check(good, 'Bride')).toEqual({ person: { name: 'Bride', date: '1996-03-14', time: '07:25', place: 'Jaipur, Rajasthan, India', latitude: 26.91, longitude: 75.79, timeZone: 'Asia/Kolkata' } });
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
  it('takes a typed position for a place that is not listed', () => {
    const typed = { place: 'x', listed: false };
    expect(check({ ...good, ...typed, latitude: '−33.9', longitude: ' 18.4 ', timeZone: 'Africa/Johannesburg' }, 'x')).toMatchObject({ person: { latitude: -33.9, longitude: 18.4, timeZone: 'Africa/Johannesburg' } });
    expect(errors({ ...typed, latitude: '', longitude: '' })).toEqual(['place']);
    expect(errors({ ...typed, latitude: '26.9', longitude: '' })).toEqual(['longitude']);
    expect(errors({ ...typed, latitude: '26.9N', longitude: '75' })).toEqual(['latitude']);
  });
  it('shows a latitude problem where it can be seen', () => {
    expect(errors({ latitude: '69.65' })).toEqual(['place']);
    expect(errors({ listed: false, latitude: '69.65' })).toEqual(['latitude']);
  });
});
