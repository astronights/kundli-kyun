import { describe, expect, it } from 'vitest';
import { castChart, dashaAt, toUTC, vimshottari } from '../../src/engine/index.ts';

const JAIPUR = { latitude: 26.91, longitude: 75.79, timeZone: 'Asia/Kolkata' };

describe('time zones', () => {
  it.each([
    ['1981-12-31', '12:00', 'Asia/Singapore', '1981-12-31T04:30:00.000Z'],
    ['1982-01-02', '12:00', 'Asia/Singapore', '1982-01-02T04:00:00.000Z'],
    ['1943-06-01', '12:00', 'Asia/Kolkata', '1943-06-01T05:30:00.000Z'], // wartime, UTC+6:30
    ['1996-03-14', '07:25', 'Asia/Kolkata', '1996-03-14T01:55:00.000Z'],
    ['2024-11-03', '01:30', 'America/New_York', '2024-11-03T05:30:00.000Z'], // happens twice: first one
    ['2024-03-10', '02:30', 'America/New_York', '2024-03-10T07:30:00.000Z'], // never happened: an hour later
  ])('%s %s in %s', (date, time, zone, utc) => expect(toUTC(date, time, zone).toISOString()).toBe(utc));

  it('rejects an unreadable date', () => expect(() => toUTC('', '12:00', 'Asia/Kolkata')).toThrow('Invalid birth date'));
});

describe('birth time not known', () => {
  const chart = castChart({ ...JAIPUR, date: '1996-03-14', time: null });
  it('uses noon, hides the ascendant and counts houses from the Moon', () => {
    expect(chart.utc.toISOString()).toBe('1996-03-14T06:30:00.000Z');
    expect(chart.ascendant).toBeNull();
    expect(chart.housesFrom).toBe('moon');
    expect(chart.house.Mo).toBe(1);
  });
  it('reports the Moon at both ends of the day', () => {
    expect(chart.moonDay!.nakshatras).toContain(chart.nakshatra);
    expect(castChart({ ...JAIPUR, date: '1996-03-14', time: '12:00' }).moonDay).toBeNull();
  });
});

describe('latitude limit', () => {
  const at = (latitude: number) => () => castChart({ ...JAIPUR, latitude, date: '1996-03-14', time: '07:25' });
  it('accepts 66° and refuses anything beyond', () => {
    expect(at(66)).not.toThrow();
    expect(at(-66)).not.toThrow();
    expect(at(66.1)).toThrow('Latitudes beyond 66° are not supported');
    expect(at(NaN)).toThrow();
  });
});

describe('Vimshottari dasha', () => {
  const YEAR = 365.25 * 864e5;
  const birth = new Date('2000-01-01T00:00:00Z');
  it('starts a full Ketu period when the Moon enters Ashwini', () => {
    const d = vimshottari(0, birth);
    expect(d.map((x) => [x.planet, Math.round((x.end - x.start) / YEAR)])).toEqual([
      ['Ke', 7], ['Ve', 20], ['Su', 6], ['Mo', 10], ['Ma', 7], ['Ra', 18], ['Ju', 16], ['Sa', 19], ['Me', 17],
    ]);
    expect(d[0]!.start).toBe(birth.getTime());
  });
  it('is half over when the Moon is halfway through its star', () => {
    const d = vimshottari(20, birth); // middle of Bharani, ruled by Venus
    expect(d[0]!.planet).toBe('Ve');
    expect((d[0]!.end - birth.getTime()) / YEAR).toBeCloseTo(10, 6);
  });
  it('has sub-periods that start with the main planet and leave no gaps', () => {
    const d = vimshottari(123.4, birth);
    d.forEach((m, i) => {
      expect(m.antardashas[0]!.planet).toBe(m.planet);
      expect(m.antardashas[0]!.start).toBe(m.start);
      expect(Math.abs(m.antardashas[8]!.end - m.end)).toBeLessThan(1);
      if (i) expect(m.start).toBe(d[i - 1]!.end);
    });
  });
  it('finds nothing outside the 120 years', () => {
    const d = vimshottari(0, birth);
    expect(dashaAt(d, birth.getTime() - 1)).toBeNull();
    expect(dashaAt(d, birth.getTime() + 121 * YEAR)).toBeNull();
    expect(dashaAt(d, birth.getTime())!.antar.planet).toBe('Ke');
  });
});
