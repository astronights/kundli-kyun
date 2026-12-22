/**
 * Builds src/places/places.txt from GeoNames data (https://www.geonames.org, CC BY 4.0).
 * See docs/places.md. Usage: node tools/places/build.ts cities500.json admin1.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { plain } from '../../src/places/search.ts';

interface City { geonameid: number; name: string; latitude: number; longitude: number; countrycode: string; population: number; timezone: string; admin1code: string; alternatenames: string[] }

/** Every listed town here. Elsewhere, only places with at least this many people. */
const SOUTH_ASIA = new Set(['IN', 'PK', 'BD', 'NP', 'LK', 'BT', 'MV']);
const MINIMUM_ELSEWHERE = 15_000;
/** Two places of one name this close are listed once. Choosing the wrong one moves the ascendant by about 0.2° at most. */
const SAME_PLACE_KM = 20;
/** Names people use that GeoNames does not list, by GeoNames id. */
const EXTRA_NAMES: Record<number, string[]> = {
  1260607: ['Goa'], 5128581: ['New York', 'NYC'], 4140963: ['Washington DC'], 2925533: ['Frankfurt'], 1735106: ['Penang'],
};
/** Small places whose population in GeoNames is that of a big city: Gorakhpur in Haryana, and Rasapudipalem. */
const WRONG_POPULATION = new Set([1270926, 1258393]);

const [citiesFile, regionsFile] = process.argv.slice(2);
if (!citiesFile || !regionsFile) throw new Error('Usage: node tools/places/build.ts cities500.json admin1.json');
const all = Object.values(JSON.parse(readFileSync(citiesFile, 'utf8')) as Record<string, City>)
  .map((c) => (WRONG_POPULATION.has(c.geonameid) ? { ...c, population: 0 } : c));
const regionNames = new Map((JSON.parse(readFileSync(regionsFile, 'utf8')) as { code: string; name: string }[]).map((r) => [r.code, r.name]));
const countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

const clean = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[|;\n]/g, ' ').replace(/[‘’ʻʼ`]/g, "'").trim();
const chosen = all.filter((c) => c.timezone && (SOUTH_ASIA.has(c.countrycode) || c.population >= MINIMUM_ELSEWHERE))
  .sort((a, b) => b.population - a.population || a.name.localeCompare(b.name) || a.latitude - b.latitude);

const kilometres = (a: City, b: City) => {
  const rad = Math.PI / 180;
  return 6371 * Math.hypot((a.latitude - b.latitude) * rad, (a.longitude - b.longitude) * rad * Math.cos(a.latitude * rad));
};
const table = () => { const index = new Map<string, number>(); return { index, id: (s: string) => { if (!index.has(s)) index.set(s, index.size); return index.get(s)!; } }; };
const zones = table();
const regions = table();
const regionOf = (c: City) => {
  const region = regionNames.get(`${c.countrycode}.${c.admin1code}`);
  const country = countryNames.of(c.countrycode)!;
  return [region && clean(region), country].filter((x) => x && x !== clean(c.name)).filter((x, i, a) => a.indexOf(x) === i).join(', ');
};

// Same name in the same region: the same town listed twice if close together, otherwise named by a bigger neighbour.
const groups = Map.groupBy(chosen, (c) => `${plain(clean(c.name))}|${regionOf(c)}`);
const suffix = new Map<City, string>();
const dropped = new Set<City>();
for (const group of groups.values()) {
  const kept: City[] = [];
  for (const c of group) { if (kept.some((k) => kilometres(k, c) < SAME_PLACE_KM)) dropped.add(c); else kept.push(c); }
  // The biggest keeps its plain name if it is the one most people mean.
  const main = kept[0]!.population >= 5 * (kept[1]?.population ?? 0) ? 1 : 0;
  if (kept.length < 2) continue;
  const neighbour = new Map<City, City>();
  for (const c of kept.slice(main)) {
    const near = chosen.filter((o) => o.countrycode === c.countrycode && o.population >= 50_000 && plain(clean(o.name)) !== plain(clean(c.name)))
      .reduce<City | null>((best, o) => (!best || kilometres(c, o) < kilometres(c, best) ? o : best), null);
    if (near) neighbour.set(c, near);
  }
  for (const [c, near] of neighbour) {
    // Two of them can share a neighbour. Then only the distance tells them apart.
    const shared = [...neighbour.values()].filter((n) => n === near).length > 1;
    suffix.set(c, shared ? ` (${kilometres(c, near).toFixed(1)} km from ${clean(near.name)})` : ` (near ${clean(near.name)})`);
  }
}

const lines = chosen.filter((c) => !dropped.has(c)).map((c) => {
  const name = clean(c.name);
  const seen = new Set([plain(name)]);
  // Older names, other spellings and Devanagari ones, only where people are likely to need them.
  const others = [...(EXTRA_NAMES[c.geonameid] ?? []), ...(SOUTH_ASIA.has(c.countrycode) ? c.alternatenames : [])].map(clean).filter((n) => {
    const key = plain(n);
    if (seen.has(key) || key.length < 2 || n.length > 30 || !/^([\p{Script=Latin}\s'.()-]+|[\p{Script=Devanagari}\s]+)$/u.test(n) || /^[A-Z]{3}$/.test(n)) return false;
    seen.add(key);
    return true;
  });
  const region = regionOf(c);
  return [name + (suffix.get(c) ?? ''), region ? regions.id(region) : '', +c.latitude.toFixed(2), +c.longitude.toFixed(2), zones.id(c.timezone), c.population, others.join(';')].join('|').replace(/\|$/, '');
});
writeFileSync(new URL('../../src/places/places.txt', import.meta.url), [[...zones.index.keys()].join('|'), [...regions.index.keys()].join('|'), ...lines].join('\n') + '\n');
console.log(`${lines.length} places, ${chosen.filter((c) => c.countrycode === 'IN' && !dropped.has(c)).length} in India, ${dropped.size} duplicates dropped`);
