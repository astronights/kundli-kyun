/** Writes 400 repeatable random charts for compare_swisseph.py to check. */
import { writeFileSync } from 'node:fs';
import { castChart } from '../../src/engine/index.ts';
import { randomBirth, seeded } from '../../tests/engine/random.ts';

const rnd = seeded(7);
const charts = Array.from({ length: 400 }, () => {
  const birth = randomBirth(rnd);
  const c = castChart(birth);
  return { ms: c.utc.getTime(), latitude: birth.latitude, longitude: birth.longitude, ascendant: c.ascendant, planets: c.longitude };
});
writeFileSync(new URL('charts.json', import.meta.url), JSON.stringify(charts));
