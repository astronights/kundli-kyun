import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exactPlace, parsePlaces, searchPlaces } from '../../src/places/search.ts';

const list = parsePlaces(readFileSync(new URL('../../src/places/places.txt', import.meta.url), 'utf8'));
const first = (typed: string) => searchPlaces(list, typed)[0]?.label;
const exact = (typed: string) => exactPlace(list, typed)?.label;

describe('the list of places', () => {
  it('covers small Indian towns', () => {
    expect(list.entries.filter((e) => e.label.endsWith(', India')).length).toBeGreaterThan(7000);
    for (const town of ['Alwar', 'Phalodi', 'Pilani', 'Tuni', 'Barmer']) expect(first(town), town).toMatch(new RegExp(`^${town}, .*, India$`));
  });
  it('has a usable position and time zone for every place', () => {
    const bad = list.entries.filter((e) => !(Math.abs(e.latitude) <= 90 && Math.abs(e.longitude) <= 180) || !e.label || !Number.isFinite(e.population));
    expect(bad).toEqual([]);
    for (const timeZone of new Set(list.entries.map((e) => e.timeZone))) expect(() => new Intl.DateTimeFormat('en', { timeZone }), timeZone).not.toThrow();
  });
  it('puts every Indian place inside India, on Indian time', () => {
    const bad = list.entries.filter((e) => e.label.endsWith(', India') && !(e.timeZone === 'Asia/Kolkata' && e.latitude > 6 && e.latitude < 37.5 && e.longitude > 68 && e.longitude < 97.5));
    // Two places across the line of control keep Pakistan's time.
    expect(bad.map((e) => `${e.label}: ${e.timeZone}`)).toEqual(['Abbaspur, Jammu and Kashmir, India: Asia/Karachi', 'Farward Kahuta, Jammu and Kashmir, India: Asia/Karachi']);
  });
  it('never shows two places with the same label', () => {
    const labels = list.entries.map((e) => e.label);
    const seen = new Set<string>();
    expect(labels.filter((l) => seen.size === seen.add(l).size)).toEqual([]);
  });
});

describe('searching', () => {
  it('finds old names, Hindi names and other spellings', () => {
    expect(first('Bombay')).toBe('Mumbai, Maharashtra, India');
    expect(first('banaras')).toBe('Varanasi, Uttar Pradesh, India');
    expect(first('जयपुर')).toBe('Jaipur, Rajasthan, India');
    expect(first('Muzzafarnagar')).toBe('Muzaffarnagar, Uttar Pradesh, India');
    expect(first('Trivendrum')).toBe('Thiruvananthapuram, Kerala, India');
  });
  it('narrows by state or country', () => {
    expect(first('Bilaspur, him')).toBe('Bilaspur, Himachal Pradesh, India');
    expect(first('Birmingham, UK')).toBe('Birmingham, England, United Kingdom');
  });
  it('is not misled by the two wrong populations in GeoNames', () => {
    expect(first('Gorakhpur')).toBe('Gorakhpur, Uttar Pradesh, India');
    expect(first('Visakhapatnam')).toBe('Visakhapatnam, Andhra Pradesh, India');
  });
  it('returns nothing for one letter or nonsense', () => {
    expect(searchPlaces(list, 'J')).toEqual([]);
    expect(searchPlaces(list, 'qqqqqqqq')).toEqual([]);
  });
});

describe('choosing for someone who typed a full name', () => {
  it('chooses when only one place can be meant', () => {
    expect(exact('jaipur')).toBe('Jaipur, Rajasthan, India');
    expect(exact('Calcutta')).toBe('Kolkata, West Bengal, India');
  });
  it('asks when there is any doubt', () => {
    for (const typed of ['Bilaspur', 'Aurangabad', 'Hyderabad', 'Udaipur', 'Jaip']) expect(exact(typed), typed).toBeUndefined();
  });
  it('asks when neither place has a known population', () => {
    const two = parsePlaces('Asia/Kolkata\nA, India|B, India\nXy|0|20|75|0|0\nXy|1|21|76|0|0\n');
    expect(exactPlace(two, 'Xy')).toBeNull();
  });
});
