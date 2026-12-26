/**
 * Compares our evaluator with the prototype, using the prototype's own rules in rules.prototype.json.
 * The rules in use now come from texts instead. Both files are private and kept out of this repo,
 * so this is skipped wherever they are missing, CI included. Run it before changing the evaluator.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { castChart, type BirthDetails } from '../../src/engine/index.ts';
import { calibrate } from '../../src/rules/calibrate.ts';
import { hits, readThemes } from '../../src/rules/evaluate.ts';
import { validate } from '../../tools/rules/validate.ts';
import { randomBirth, seeded } from '../engine/random.ts';
import { starter } from '../engine/starter.ts';

const url = (path: string) => new URL(`../../${path}`, import.meta.url);
const available = existsSync(url('rules.prototype.json')) && existsSync(url('starter/site/readings.js'));

describe.skipIf(!available)('the evaluator matches the prototype', () => {
  const load = () => {
    const scope: any = { Kundli: starter };
    for (const file of ['readings', 'calibration'])
      new Function('window', 'Readings', readFileSync(url(`starter/site/${file}.js`), 'utf8'))(scope, scope.Readings);
    const calibration = JSON.parse(/setCal\((.*)\);/.exec(readFileSync(url('starter/site/calibration.js'), 'utf8'))![1]!);
    return { readings: scope.Readings, calibration, book: validate(JSON.parse(readFileSync(url('rules.prototype.json'), 'utf8'))) };
  };

  it.each([['known', 3], ['unknown', 4]])('on 1,000 random charts with birth time %s', (kind, seed) => {
    const { readings, calibration, book } = load();
    const rnd = seeded(seed as number);
    const fired = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      const birth: BirthDetails = kind === 'known' ? randomBirth(rnd) : { ...randomBirth(rnd), time: null };
      const old = readings.tendencies(starter.chart({ date: birth.date, time: birth.time, noTime: birth.time === null, lat: birth.latitude, lon: birth.longitude, tz: birth.timeZone }));
      const now = readThemes(castChart(birth), book, calibration);
      expect(now.map((t) => [t.theme.id, t.theme.name, t.percentile, t.rulesChecked, t.hits.map((h) => [h.rule.points, h.why])]), JSON.stringify(birth))
        .toEqual(old.map((t: any) => [t.id, t.name, t.pct, t.checked, t.hits.map((h: any) => [h.w, h.why[0].toUpperCase() + h.why.slice(1)])]));
      for (const t of now) for (const h of t.hits) fired.add(h.rule.id);
    }
    // With the birth time known, every rule must have been true at least once, or it was never compared.
    if (kind === 'known') expect(book.rules.map((r) => r.id).filter((id) => !fired.has(id))).toEqual([]);
  }, 60_000);

  it('gives the same calibration', () => {
    const { calibration, book } = load();
    expect(calibrate(book)).toEqual(calibration);
  }, 60_000);
});

describe.skipIf(!existsSync(url('rules.json')))('the rules in use', () => {
  const book = () => validate(JSON.parse(readFileSync(url('rules.json'), 'utf8')));
  it('each cite a verse and count it once', () => {
    for (const r of book().rules) {
      expect(r.source, r.id).toMatchObject({ text: expect.stringMatching(/^(Brihat Parashara Hora Shastra|Phaladeepika)$/), chapter: expect.stringMatching(/^\d+\.\d+/) });
      expect([1, -1], r.id).toContain(r.points);
    }
  });
  it('can each be true, and always have a text', () => {
    const { rules } = book();
    const rnd = seeded(9);
    const fired = new Set<string>();
    for (let i = 0; i < 4000; i++) for (const h of hits(castChart(randomBirth(rnd)), rules)) fired.add(h.rule.id);
    expect(rules.map((r) => r.id).filter((id) => !fired.has(id))).toEqual([]);
  }, 60_000);
});
