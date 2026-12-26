import { describe, expect, it } from 'vitest';
import { castChart } from '../../src/engine/index.ts';
import { compareThemes } from '../../src/rules/couple.ts';
import { hits, match, ordinal, readThemes, type ThemeResult } from '../../src/rules/evaluate.ts';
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
  expect(read({ 0: 1 })).toMatchObject({ percentile: 98 });
  // Few births score lower, but the reasons still point up, so it is not called low.
  expect(read({ 2: 0.1, 3: 0.9 })).toMatchObject({ percentile: 5, level: 'mid' });
  book.rules = [rule({ gana: ['Manushya'] }, 'x', -2)];
  expect(read({ [-2]: 0.1, 0: 0.9 })).toMatchObject({ percentile: 5, level: 'low', text: 'low text' });
  // One verse is not enough for a claim, even when it is rare.
  book.rules = [rule({ gana: ['Manushya'] }, 'x', 1)];
  expect(read({ 0: 0.9, 1: 0.1 })).toMatchObject({ percentile: 95, level: 'mid' });
});

it('claims nothing when no rule is true, however few births score as low', () => {
  const theme = { id: 'test', name: 'Test', high: 'h', mid: 'm', low: 'l' };
  const book = { themes: [theme], rules: [rule({ gana: ['Deva'] }, 'x', 2)], texts: {} };
  expect(readThemes(chart, book, { full: { test: { 0: 0.1, 2: 0.9 } }, moon: {} })[0]).toMatchObject({ level: 'none', hits: [], text: 'Our texts say nothing about this for this chart.' });
});

describe('comparing two people', () => {
  const theme = { id: 'test', name: 'Test', high: 'h', mid: 'm', low: 'l' };
  const person = (score: number, percentile: number, level: ThemeResult['level']): ThemeResult[] => [{ theme, score, percentile, level, text: '', hits: [], rulesChecked: 1 }];
  const texts = Object.fromEntries(['one', 'both', 'neither', 'ask'].map((k) => [`couple.test.${k}`, k === 'one' ? '{A} over {B}' : k]));
  const kind = (a: ThemeResult[], b: ThemeResult[]) => { const c = compareThemes(a, b, ['A1', 'B1'], texts)[0]!; return [c.kind, c.text]; };
  it('needs something about both, and more than one verse between them', () => {
    expect(kind(person(-1, 5, 'low'), person(1, 80, 'high'))).toEqual(['one', 'B1 over A1']);
    expect(kind(person(0, 30, 'mid'), person(1, 80, 'high'))[0]).toBe('close');
    expect(kind(person(0, 30, 'none'), person(3, 98, 'high'))[0]).toBe('unclear');
    expect(kind(person(1, 80, 'high'), person(2, 95, 'high'))[0]).toBe('both');
    expect(kind(person(-1, 5, 'low'), person(-1, 5, 'low'))[0]).toBe('neither');
  });
});
