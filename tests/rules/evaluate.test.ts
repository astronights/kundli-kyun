import { describe, expect, it } from 'vitest';
import { castChart } from '../../src/engine/index.ts';
import { hits, match, ordinal, readThemes } from '../../src/rules/evaluate.ts';
import type { Condition, Rule } from '../../src/rules/types.ts';

/** The sample bride. The first test states the facts the others rely on. */
const birth = { date: '1996-03-14', time: '07:25', latitude: 26.91, longitude: 75.79, timeZone: 'Asia/Kolkata' };
const chart = castChart(birth);
const noTime = castChart({ ...birth, time: null });
const rule = (when: Condition, because: Rule['because'], points = 1): Rule => ({ id: 'test.rule', theme: 'test', when, points, because, source: null, status: 'unverified', reviewedBy: null });
const why = (when: Condition, because: Rule['because'], c = chart) => hits(c, [rule(when, because)])[0]?.why;

it('uses a chart with these facts', () => {
  expect(chart.firstSign).toBe(11);
  expect(chart.house).toEqual({ Su: 12, Mo: 10, Ma: 12, Me: 12, Ju: 10, Ve: 2, Sa: 1, Ra: 7, Ke: 1 });
});

describe('conditions', () => {
  const table: [string, Condition, boolean][] = [
    ['planet in house', { planet: ['Ve'], inHouse: [1, 2] }, true],
    ['planet not in house', { planet: ['Ve'], inHouse: [3] }, false],
    ['any of several planets', { planet: ['Ve', 'Sa'], inHouse: [1] }, true],
    ['lord in house', { lordOf: 1, inHouse: [10] }, true],
    ['planet in sign', { planet: ['Mo'], inSign: ['Sagittarius'] }, true],
    ['planet in sign type', { planet: ['Mo'], inSignType: 'dual' }, true],
    ['planet in element', { planet: ['Mo'], inSignType: 'water' }, false],
    ['ascendant sign', { signOnHouse: 1, inSign: ['Pisces'] }, true],
    ['sign type on house', { signOnHouse: 2, inSignType: 'movable' }, true],
    ['dignity', { planet: ['Ju'], dignity: ['own-sign'] }, true],
    ['conjunct a planet', { planet: ['Mo'], conjunct: ['Ju'] }, true],
    ['conjunct a lord', { planet: ['Mo'], conjunct: [{ lordOf: 1 }] }, true],
    ['never conjunct itself', { lordOf: 1, conjunct: [{ lordOf: 10 }] }, false],
    ['aspects a planet', { planet: ['Sa'], aspects: ['Mo'] }, true],
    ['aspects a house', { planet: ['Ju'], aspectsHouse: [2] }, true],
    ['sitting is not aspecting', { planet: ['Sa'], aspectsHouse: [1] }, false],
    ['sitting is influencing', { planet: ['Sa'], influencesHouse: [1] }, true],
    ['gana', { gana: ['Manushya'] }, true],
    ['Moon phase', { moonPhase: 'waning' }, true],
    ['birth time known', { birthTimeKnown: true }, true],
    ['all', { all: [{ gana: ['Manushya'] }, { gana: ['Deva'] }] }, false],
    ['any', { any: [{ gana: ['Manushya'] }, { gana: ['Deva'] }] }, true],
    ['not', { not: { gana: ['Deva'] } }, true],
  ];
  it.each(table)('%s', (_, when, expected) => expect(match(chart, when) !== null).toBe(expected));
  it('knows when the birth time is missing', () => expect(match(noTime, { birthTimeKnown: false })).not.toBeNull());
});

describe('explanations', () => {
  it('fills in the facts', () => {
    expect(why({ lordOf: 1, inHouse: [10] }, '{planet}, {house}, {sign}')).toBe('Jupiter, 10th, Sagittarius');
    expect(why({ planet: ['Ma', 'Su', 'Ve'], inHouse: [12] }, '{planets}')).toBe('Sun and Mars');
    expect(why({ planet: ['Mo'], conjunct: ['Ve', 'Ju'] }, 'with {other}')).toBe('with Jupiter');
  });
  it('uses the first text that applies', () => {
    const a: Condition = { planet: ['Mo'], inHouse: [4] };
    const b: Condition = { planet: ['Ve'], inHouse: [2] };
    expect(why({ any: [a, b] }, [{ when: a, text: 'no' }, { when: b, text: '{planet}' }])).toBe('Venus');
  });
  it('refuses to show a gap', () => expect(() => why({ gana: ['Manushya'] }, '{planet}')).toThrow('nothing to put in {planet}'));
  it('writes ordinals', () => expect([1, 2, 3, 4, 11, 12, 13, 21].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st']));
});

it('turns a score into a percentile and level', () => {
  const theme = { id: 'test', name: 'Test', high: 'high text', mid: 'mid text', low: 'low text' };
  const book = { themes: [theme], rules: [rule({ gana: ['Manushya'] }, 'x', 2)], texts: {} };
  const read = (shares: Record<string, number>) => readThemes(chart, book, { full: { test: shares }, moon: {} })[0]!;
  expect(read({ 0: 0.6, 2: 0.4 })).toMatchObject({ score: 2, percentile: 80, level: 'high', text: 'high text' });
  expect(read({ 2: 1 })).toMatchObject({ percentile: 50, level: 'mid' });
  expect(read({ 2: 0.1, 3: 0.9 })).toMatchObject({ percentile: 5, level: 'low' });
  expect(read({ 0: 1 })).toMatchObject({ percentile: 98 });
});
