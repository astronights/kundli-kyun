import { describe, expect, it } from 'vitest';
import { ashtakoot, mangalDosha, type Chart, type Planet } from '../../src/engine/index.ts';
import { mangalPair, mangalText } from '../../src/content/en.ts';

/** Mars in `mars` from an Aries ascendant. The Moon, Venus and the rest stay where they neither count nor aspect, unless moved. */
function chart(mars: number, moved: Partial<Record<Planet, number>> = {}, more: Partial<Chart> = {}): Chart {
  const house = { Su: mars % 12 + 1, Mo: mars % 12 + 1, Me: mars % 12 + 1, Ju: mars % 12 + 1, Ve: mars % 12 + 1, Sa: mars % 12 + 1, Ra: mars % 12 + 1, Ke: mars % 12 + 1, ...moved, Ma: mars };
  const sign = Object.fromEntries(Object.entries(house).map(([p, h]) => [p, h - 1])) as Record<Planet, number>;
  return { housesFrom: 'ascendant', firstSign: 0, house, sign, waningMoon: false, ...more } as Chart;
}
const level = (c: Chart) => mangalDosha(c).level;

describe('Mangal dosha, Brihat Parashara Hora Shastra 80.47-49', () => {
  it('counts only the 4th, 7th, 8th and 12th from the ascendant', () => {
    expect(Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => level(chart(h)) === 'present')).toEqual([4, 7, 8, 12]);
  });

  it('is cancelled by a benefic with Mars or aspecting it', () => {
    for (const p of ['Ju', 'Ve', 'Mo'] as const) expect(mangalDosha(chart(7, { [p]: 7 })).exceptions).toEqual([{ planet: p, how: 'conjunct' }]);
    for (const p of ['Ju', 'Ve', 'Mo', 'Me'] as const) expect(mangalDosha(chart(7, { [p]: 1 })).exceptions).toEqual([{ planet: p, how: 'aspect' }]);
    expect(level(chart(7, { Ju: 3 }))).toBe('cancelled');
    expect(level(chart(7, { Ju: 11 }))).toBe('cancelled');
  });

  it('is not cancelled by a malefic, a waning Moon, or Mercury with a malefic', () => {
    for (const p of ['Su', 'Sa', 'Ra', 'Ke', 'Me'] as const) expect(level(chart(7, { [p]: 7 })), p).toBe('present');
    expect(level(chart(7, { Mo: 7 }, { waningMoon: true }))).toBe('present');
    expect(level(chart(7, { Me: 1, Sa: 1 }))).toBe('present');
    expect(level(chart(7, { Me: 1, Mo: 1 }, { waningMoon: true }))).toBe('present');
  });

  it('lists what only the wider tradition counts, without changing the level', () => {
    const second = mangalDosha(chart(2));
    expect(second.level).toBe('none');
    // Moon and Venus are in the 3rd, so Mars is 12th from both.
    expect(second.wider).toEqual([{ reference: 'ascendant', house: 2 }, { reference: 'moon', house: 12 }, { reference: 'venus', house: 12 }]);
    expect(mangalText(second).facts.at(-1)).toBe('Some families also count Mars 2nd from the ascendant, 12th from the Moon and 12th from Venus.');
    expect(mangalDosha(chart(7)).wider.map((w) => w.reference)).toEqual(['moon', 'venus']);
  });

  it('needs a birth time', () => {
    const c = mangalDosha(chart(7, {}, { housesFrom: 'moon' }));
    expect([c.level, c.house, c.exceptions]).toEqual(['unknown', null, []]);
  });

  it('has no effect when both have it', () => {
    const [present, cancelled, none, unknown] = [chart(7), chart(7, { Ju: 7 }), chart(3), chart(7, {}, { housesFrom: 'moon' })].map(mangalDosha);
    expect(mangalPair([present!, present!])).toBe('Balanced, both have it');
    expect(mangalPair([present!, none!])).toBe('One-sided');
    expect(mangalPair([cancelled!, present!])).toBe('One-sided');
    expect(mangalPair([cancelled!, none!])).toBe('Cancelled');
    expect(mangalPair([none!, none!])).toBe('Clear');
    expect(mangalPair([present!, unknown!])).toBe('Needs both birth times');
  });
});

describe('Nadi and Bhakoot dosha, Narada Purana I.56', () => {
  const sign = (n: number) => n * 30 + 1;
  it('excuses 2/12 and 5/9 when the rulers are the same or friends (504)', () => {
    expect(ashtakoot(sign(9), sign(10)).bhakootDosha).toEqual({ axis: '2/12', exceptions: ['same-lord'] });
    expect(ashtakoot(sign(0), sign(4)).bhakootDosha).toEqual({ axis: '5/9', exceptions: ['mutual-friends'] });
    expect(ashtakoot(sign(1), sign(0)).bhakootDosha).toEqual({ axis: '2/12', exceptions: [] });
  });
  it('never excuses 6/8 (504)', () => {
    // Aries and Scorpio share Mars; Leo and Pisces have friends as rulers.
    for (const [a, b] of [[0, 7], [7, 0], [4, 11], [1, 6]] as const) expect(ashtakoot(sign(a), sign(b)).bhakootDosha).toEqual({ axis: '6/8', exceptions: [] });
  });
  it('never excuses one star in one sign, whatever the quarter (498)', () => {
    expect(ashtakoot(1, 12).nadiDosha).toEqual({ nadi: 'Adi', exceptions: [] });
  });
  it('excuses one sign with two stars, or one star across two signs (497)', () => {
    expect(ashtakoot(70, 81).nadiDosha).toEqual({ nadi: 'Adi', exceptions: ['same-sign-different-star'] });
    expect(ashtakoot(28, 32).nadiDosha).toEqual({ nadi: 'Antya', exceptions: ['same-star-different-sign'] });
  });
});
