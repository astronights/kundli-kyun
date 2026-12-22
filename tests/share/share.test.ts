import { describe, expect, it } from 'vitest';
import { SAMPLE } from '../../src/content/sample.ts';
import { readCouple } from '../../src/report/reading.ts';
import { lock, unlock } from '../../src/share/lock.ts';
import { readShared, toShared } from '../../src/share/shared.ts';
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
