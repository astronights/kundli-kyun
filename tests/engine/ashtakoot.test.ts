import { describe, expect, it } from 'vitest';
import {
  GANAS, NADIS, NAKSHATRAS, SIGNS, VARNAS, VASHYAS, YONIS, ashtakoot, bhakootPoints, castChart, ganaOf, ganaPoints, maitriPoints, nadiOf, nadiPoints,
  taraPoints, varnaOf, varnaPoints, vashyaOf, vashyaPoints, yoniOf, yoniPoints, type SignLord,
} from '../../src/engine/index.ts';

/** Written out by hand, not read from the engine's own tables. Rows are the bride, columns the groom. */
const grid = <T>(rows: readonly T[], points: (bride: T, groom: T) => number) => rows.map((b) => rows.map((g) => points(b, g)));
const starsBy = <T extends string>(names: readonly T[], of: (star: number) => T) =>
  Object.fromEntries(names.map((n) => [n, NAKSHATRAS.filter((_, i) => of(i) === n)]));
const signsBy = (names: readonly string[], of: (sign: number) => string) =>
  Object.fromEntries(names.map((n) => [n, SIGNS.filter((_, i) => of(i) === n)]));

describe('sample couple', () => {
  it('scores 24.5', () => {
    const bride = castChart({ date: '1996-03-14', time: '07:25', latitude: 26.91, longitude: 75.79, timeZone: 'Asia/Kolkata' });
    const groom = castChart({ date: '1994-07-09', time: '21:10', latitude: 18.52, longitude: 73.86, timeZone: 'Asia/Kolkata' });
    const match = ashtakoot(bride.longitude.Mo, groom.longitude.Mo);
    expect(Object.fromEntries(match.kootas.map((k) => [k.id, k.points]))).toEqual({
      varna: 1, vashya: 1, tara: 1.5, yoni: 3, maitri: 4, gana: 6, bhakoot: 0, nadi: 8,
    });
    expect(match.total).toBe(24.5);
    expect(match.bhakootDosha).toEqual({ axis: '6/8', exceptions: [] });
    expect(match.nadiDosha).toBeNull();
  });
});

describe('koota tables', () => {
  it('varna', () => {
    expect(signsBy(VARNAS, varnaOf)).toEqual({
      Shudra: ['Gemini', 'Libra', 'Aquarius'], Vaishya: ['Taurus', 'Virgo', 'Capricorn'],
      Kshatriya: ['Aries', 'Leo', 'Sagittarius'], Brahmin: ['Cancer', 'Scorpio', 'Pisces'],
    });
    expect(grid(VARNAS, varnaPoints)).toEqual([[1, 1, 1, 1], [0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1]]);
  });

  it('vashya', () => {
    expect(Array.from({ length: 24 }, (_, i) => vashyaOf(i * 15))).toEqual([
      'Chatushpada', 'Chatushpada', 'Chatushpada', 'Chatushpada', 'Manava', 'Manava', 'Jalachara', 'Jalachara', 'Vanachara', 'Vanachara', 'Manava', 'Manava',
      'Manava', 'Manava', 'Keeta', 'Keeta', 'Manava', 'Chatushpada', 'Chatushpada', 'Jalachara', 'Manava', 'Manava', 'Jalachara', 'Jalachara',
    ]);
    expect(grid(VASHYAS, vashyaPoints)).toEqual([[2, 1, 1, 0, 1], [1, 2, 0.5, 0, 1], [1, 0.5, 2, 1, 1], [0, 0, 1, 2, 0], [1, 1, 1, 0, 2]]);
  });

  it('tara', () => {
    // Groom's star counted from the bride's, 1st to 9th, then repeating. The counts there and back are
    // 1/1, 2/9, 3/8, 4/7, 5/6, 6/5, 7/4, 8/3, 9/2, and any 3, 5 or 7 loses half. No pair loses both.
    const row = [3, 3, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 3];
    expect(NAKSHATRAS.map((_, i) => taraPoints(0, i))).toEqual([...row, ...row, ...row]);
    NAKSHATRAS.forEach((_, a) => NAKSHATRAS.forEach((_, b) => expect(taraPoints(a, b)).toBe(taraPoints(0, (b - a + 27) % 27))));
  });

  it('yoni', () => {
    expect(starsBy(YONIS, yoniOf)).toEqual({
      Horse: ['Ashwini', 'Shatabhisha'], Elephant: ['Bharani', 'Revati'], Sheep: ['Krittika', 'Pushya'], Serpent: ['Rohini', 'Mrigashira'],
      Dog: ['Ardra', 'Mula'], Cat: ['Punarvasu', 'Ashlesha'], Rat: ['Magha', 'Purva Phalguni'], Cow: ['Uttara Phalguni', 'Uttara Bhadrapada'],
      Buffalo: ['Hasta', 'Swati'], Tiger: ['Chitra', 'Vishakha'], Deer: ['Anuradha', 'Jyeshtha'], Monkey: ['Purva Ashadha', 'Shravana'],
      Mongoose: ['Uttara Ashadha'], Lion: ['Dhanishta', 'Purva Bhadrapada'],
    });
    const points = grid(YONIS, yoniPoints);
    expect(points).toEqual([
      [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
      [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
      [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
      [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
      [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
      [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
      [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
      [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
      [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
      [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
      [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
      [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
      [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
      [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
    ]);
    points.forEach((row, i) => row.forEach((p, j) => expect(p, `${YONIS[i]} and ${YONIS[j]}`).toBe(points[j]![i])));
    const enemies = YONIS.flatMap((a, i) => YONIS.slice(i).filter((b) => yoniPoints(a, b) === 0).map((b) => `${a}-${b}`));
    expect(enemies).toEqual(['Horse-Buffalo', 'Elephant-Lion', 'Sheep-Monkey', 'Serpent-Mongoose', 'Dog-Deer', 'Cat-Rat', 'Cow-Tiger']);
  });

  it('graha maitri', () => {
    const lords: SignLord[] = ['Su', 'Mo', 'Ma', 'Me', 'Ju', 'Ve', 'Sa'];
    expect(grid(lords, maitriPoints)).toEqual([
      [5, 5, 5, 4, 5, 0, 0],
      [5, 5, 4, 1, 4, 0.5, 0.5],
      [5, 4, 5, 0.5, 5, 3, 0.5],
      [4, 1, 0.5, 5, 0.5, 5, 4],
      [5, 4, 5, 0.5, 5, 0.5, 3],
      [0, 0.5, 3, 5, 0.5, 5, 5],
      [0, 0.5, 0.5, 4, 3, 5, 5],
    ]);
  });

  it('gana', () => {
    expect(starsBy(GANAS, ganaOf)).toEqual({
      Deva: ['Ashwini', 'Mrigashira', 'Punarvasu', 'Pushya', 'Hasta', 'Swati', 'Anuradha', 'Shravana', 'Revati'],
      Manushya: ['Bharani', 'Rohini', 'Ardra', 'Purva Phalguni', 'Uttara Phalguni', 'Purva Ashadha', 'Uttara Ashadha', 'Purva Bhadrapada', 'Uttara Bhadrapada'],
      Rakshasa: ['Krittika', 'Ashlesha', 'Magha', 'Chitra', 'Vishakha', 'Jyeshtha', 'Mula', 'Dhanishta', 'Shatabhisha'],
    });
    expect(grid(GANAS, ganaPoints)).toEqual([[6, 5, 1], [6, 6, 0], [1, 0, 6]]);
  });

  it('bhakoot', () => {
    expect(Array.from({ length: 12 }, (_, i) => bhakootPoints(i + 1))).toEqual([7, 0, 7, 7, 0, 0, 7, 0, 0, 7, 7, 0]);
  });

  it('nadi', () => {
    expect(starsBy(NADIS, nadiOf)).toEqual({
      Adi: ['Ashwini', 'Ardra', 'Punarvasu', 'Uttara Phalguni', 'Hasta', 'Jyeshtha', 'Mula', 'Shatabhisha', 'Purva Bhadrapada'],
      Madhya: ['Bharani', 'Mrigashira', 'Pushya', 'Purva Phalguni', 'Chitra', 'Anuradha', 'Purva Ashadha', 'Dhanishta', 'Uttara Bhadrapada'],
      Antya: ['Krittika', 'Rohini', 'Ashlesha', 'Magha', 'Swati', 'Vishakha', 'Uttara Ashadha', 'Shravana', 'Revati'],
    });
    expect(grid(NADIS, nadiPoints)).toEqual([[0, 8, 8], [8, 0, 8], [8, 8, 0]]);
  });
});
