import { describe, expect, it } from 'vitest';
import {
  PLANETS, ashtakoot, aspectsHouse, aspectsPlanet, castChart, conjunct, dashaAt, dignity, ganaOf, houseOfLord, influencesHouse, lordOfHouse,
  mangalDosha, planetsInHouse, type Ashtakoot, type BirthDetails, type Chart, type Mangal,
} from '../../src/engine/index.ts';
import { randomBirth, seeded } from './random.ts';
import { starter } from './starter.ts';

const DIGNITY = { exalted: 'Exalted', debilitated: 'Debilitated', 'own-sign': 'Own sign' };
const HOUSES = Array.from({ length: 12 }, (_, i) => i + 1);

const oldChart = (b: BirthDetails) =>
  starter.chart({ date: b.date, time: b.time, noTime: b.time === null, lat: b.latitude, lon: b.longitude, tz: b.timeZone });

/** Everything the prototype derives from a chart, in its own shape. */
function oldFacts(c: any) {
  return {
    utc: c.utc.getTime(), ayanamsa: c.ay, ascendant: c.asc, first: c.lagna, navamsaFirst: c.d9lagna,
    longitude: c.lon, sign: c.sign, house: c.house, navamsa: c.d9, star: c.nak, pada: c.pada, gana: c.gana, waning: c.waning,
    moonDay: c.nakRange ? [c.nakRange, c.signRange] : null,
    dashas: c.dashas.map((d: any) => [d.p, d.start, d.end, d.sub.map((s: any) => [s.p, s.start, s.end])]),
    lords: HOUSES.map((h) => [c.lord(h), c.lordIn(h), c.at(h)]),
    dignity: PLANETS.map((p) => c.dignity(p)),
    planetPairs: PLANETS.map((p) => PLANETS.map((q) => [c.conj(p, q), c.asp(p, q)])),
    planetHouses: PLANETS.map((p) => HOUSES.map((h) => [c.aspH(p, h), c.touch(p, h)])),
  };
}
function newFacts(c: Chart) {
  return {
    utc: c.utc.getTime(), ayanamsa: c.ayanamsa, ascendant: c.ascendant, first: c.firstSign, navamsaFirst: c.navamsaFirstSign,
    longitude: c.longitude, sign: c.sign, house: c.house, navamsa: c.navamsaSign, star: c.nakshatra, pada: c.pada, gana: ganaOf(c.nakshatra)[0], waning: c.waningMoon,
    moonDay: c.moonDay && [c.moonDay.nakshatras, c.moonDay.signs],
    dashas: c.dashas.map((d) => [d.planet, d.start, d.end, d.antardashas.map((s) => [s.planet, s.start, s.end])]),
    lords: HOUSES.map((h) => [lordOfHouse(c, h), houseOfLord(c, h), planetsInHouse(c, h)]),
    dignity: PLANETS.map((p) => { const d = dignity(p, c.sign[p]); return d ? DIGNITY[d] : ''; }),
    planetPairs: PLANETS.map((p) => PLANETS.map((q) => [conjunct(c, p, q), aspectsPlanet(c, p, q)])),
    planetHouses: PLANETS.map((p) => HOUSES.map((h) => [aspectsHouse(c, p, h), influencesHouse(c, p, h)])),
  };
}

/** The exceptions now follow the texts instead of the prototype, so they are tested in doshas.test.ts. */
function oldMatch(m: any) {
  const dosha = (id: string) => m.dosha.find((d: any) => d.id === id);
  const bhakoot = dosha('Bhakoot dosha');
  const nadi = dosha('Nadi dosha');
  return {
    points: m.K.map((k: any) => [k.max, k.pts]), total: m.total,
    bhakoot: bhakoot ? bhakoot.why.match(/fall (\d+)\w+ and (\d+)/).slice(1).join('/') : null,
    nadi: nadi ? nadi.why.split(' ')[2] : null,
  };
}
const newMatch = (m: Ashtakoot) => ({
  points: m.kootas.map((k) => [k.max, k.points]), total: m.total, bhakoot: m.bhakootDosha?.axis ?? null, nadi: m.nadiDosha?.nadi ?? null,
});
/** The prototype's placements are ours and the wider tradition's together. */
const oldMangal = (m: any) => m.from.map((f: any) => [f.n.toLowerCase(), f.h]);
const newMangal = (m: Mangal) => [...(m.house === null ? [] : [['ascendant', m.house]]), ...m.wider.map((f) => [f.reference, f.house])];

describe('the port matches the prototype', () => {
  it.each([['known', 1], ['unknown', 2]])('on 500 random charts with birth time %s', (kind, seed) => {
    const rnd = seeded(seed as number);
    for (let i = 0; i < 500; i++) {
      const known = randomBirth(rnd);
      const birth: BirthDetails = kind === 'known' ? known : { ...known, time: null };
      const old = oldChart(birth);
      const now = castChart(birth);
      expect(newFacts(now), JSON.stringify(birth)).toEqual(oldFacts(old));
      expect(newMangal(mangalDosha(now)), JSON.stringify(birth)).toEqual(oldMangal(starter.mangal(old)));
      const when = now.utc.getTime() + rnd() * 130 * 365.25 * 864e5;
      const a = dashaAt(now.dashas, when);
      const b = starter.dashaAt(old, when);
      expect(a && [a.maha.planet, a.antar.planet]).toEqual(b ? [b.maha.p, b.antar.p] : null);
    }
  });

  it('on every pair of birth-star quarters, with each quarter split in two', () => {
    // 216 steps of 1°40′ hit every sign, half-sign, star and quarter.
    const moons = Array.from({ length: 216 }, (_, i) => (i + 0.5) * (360 / 216));
    const old = moons.map((lon) => {
      const star = starter.nak(lon);
      return { lon: { Mo: lon }, sign: { Mo: starter.sign(lon) }, nak: star, pada: starter.pada(lon), gana: ganaOf(star)[0] };
    });
    const different: string[] = [];
    moons.forEach((bride, i) => moons.forEach((groom, j) => {
      const a = JSON.stringify(newMatch(ashtakoot(bride, groom)));
      const b = JSON.stringify(oldMatch(starter.ashtakoot(old[i], old[j])));
      if (a !== b) different.push(`${bride} ${groom}: ${a} was ${b}`);
    }));
    expect(different).toEqual([]);
  });
});
