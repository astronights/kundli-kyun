import { describe, expect, it } from 'vitest';
import { SAMPLE } from '../../src/content/sample.ts';
import { readCouple, readPerson } from '../../src/report/reading.ts';
import { lock, unlock } from '../../src/share/lock.ts';
import { canLink, readShared, toHighlights, toShared } from '../../src/share/shared.ts';
import { RULES } from '../e2e/fixture.ts';

const shared = toShared(readCouple(SAMPLE, RULES));

describe('what a private link holds', () => {
  it('is only this', () => {
    expect(shared).toEqual({
      v: 1, names: ['Ananya', 'Rohan'], points: [1, 1, 1.5, 3, 4, 6, 0, 8], unknown: null, doshas: ['One-sided', 'Clear', 'Present'],
      differences: shared.differences,
    });
    for (const d of shared.differences) expect(Object.keys(d)).toEqual(['theme', 'kind', 'more']);
    expect(shared.differences.length).toBeGreaterThan(0);
  });
  it('says whose birth time is missing, and the range, but not the star or sign', () => {
    const s = toShared(readCouple([{ ...SAMPLE[0], time: null }, SAMPLE[1]], RULES));
    expect(s.unknown).toEqual({ who: [true, false], low: expect.any(Number), high: expect.any(Number) });
    expect(readShared(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  it('is refused if any part is wrong', () => {
    expect(readShared(JSON.parse(JSON.stringify(shared)))).toEqual(shared);
    for (const bad of [null, 'x', {}, { ...shared, v: 2 }, { ...shared, names: ['A'] }, { ...shared, names: ['A', 'x'.repeat(81)] }, { ...shared, points: [9, 1, 1, 1, 1, 1, 1, 1] },
      { ...shared, points: [1] }, { ...shared, doshas: ['Clear'] }, { ...shared, unknown: { who: [true] } }, { ...shared, unknown: undefined }, { ...shared, differences: [null] },
      { ...shared, differences: [{ theme: 'a', kind: 'x', more: 0 }] }]) expect(readShared(bad), JSON.stringify(bad)).toBeNull();
  });
});

describe('one person’s highlights', () => {
  const highlights = toHighlights(readPerson(SAMPLE[0], RULES));
  it('are only the name, Moon sign and themes', () => {
    expect(highlights).toEqual({ v: 1, kind: 'one', name: 'Ananya', moon: 8, themes: ['alpha'] });
    expect(readShared(JSON.parse(JSON.stringify(highlights)))).toEqual(highlights);
  });
  it('leave out a Moon sign that changed on a day with no birth time', () => {
    const moons = Array.from({ length: 10 }, (_, i) => toHighlights(readPerson({ ...SAMPLE[0], date: `1996-03-${10 + i}`, time: null }, RULES)).moon);
    expect(moons).toContain(null);
    expect(moons.some((m) => m !== null)).toBe(true);
  });
  it('are refused if any part is wrong', () => {
    for (const bad of [{ v: 2 }, { name: '' }, { moon: 12 }, { moon: 1.5 }, { moon: undefined }, { themes: ['a', 'b', 'c', 'd'] }, { themes: [1] }, { themes: null }])
      expect(readShared({ ...highlights, ...bad }), JSON.stringify(bad)).toBeNull();
  });
});

describe('someone under 18', () => {
  const child = { ...SAMPLE[0], date: `${new Date().getFullYear() - 10}-01-01` };
  const rules = structuredClone(RULES);
  rules.themes[1]!.low = 'Prefers a partner’s company.';
  rules.rules[0]!.because = 'Fond of their spouse';
  rules.texts['dasha.Ve'] = 'love, marriage, comfort and money';
  it('sees nothing about love or marriage, and gets no link', () => {
    const r = readPerson(child, rules);
    expect(canLink(child)).toBe(false);
    expect(r.mangal).toBeNull();
    expect(r.texts['dasha.Ve']).toBe('comfort and money');
    expect(r.themes.map((t) => t.theme.id)).toEqual(['alpha']);
    expect(JSON.stringify(r.themes)).not.toMatch(/spouse|partner/i);
  });
  it('is only for children', () => {
    expect(canLink(SAMPLE[0])).toBe(true);
    expect(readPerson(SAMPLE[0], rules).mangal).not.toBeNull();
    expect(readPerson(SAMPLE[0], rules).themes).toHaveLength(2);
  });
});

describe('the lock', () => {
  it('opens with its own key only, and notices a change', async () => {
    const a = await lock(shared);
    const b = await lock(shared);
    expect(a.body).toMatch(/^[\w-]{40,4096}$/);
    expect(a.key).toMatch(/^[\w-]{43}$/);
    expect(a.body).not.toBe(b.body);
    expect(await unlock(a.body, a.key)).toEqual(shared);
    await expect(unlock(a.body, b.key)).rejects.toThrow();
    await expect(unlock((a.body[0] === 'A' ? 'B' : 'A') + a.body.slice(1), a.key)).rejects.toThrow();
  });
  it('fits the longest names in any script', async () => {
    const { body } = await lock({ ...shared, names: ['प'.repeat(80), '👰'.repeat(40)] });
    expect(body.length).toBeLessThan(4096);
  });
});
