/** Finds birth places. Everything happens in the browser: what is typed is never sent anywhere. */

export interface Place {
  /** Name, state and country, enough to tell it from others of the same name. */
  label: string;
  latitude: number; longitude: number; timeZone: string;
}
interface Entry extends Place { population: number; keys: string[]; readonly sounds: string[] }
export interface PlaceList { entries: Entry[] }

/** Lower case, no accents, spaces or punctuation. Vowel signs of Indian scripts are kept. */
export const plain = (s: string): string => (/^[\x20-\x7e]*$/.test(s) ? s.toLowerCase().replace(/[^a-z0-9]+/g, '') // The same result, faster.
  : s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, ''));

/** Folds common ways of spelling the same Indian sound, so Vizianagram finds Vizianagaram. */
export const sound = (key: string): string =>
  key.replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo|ou/g, 'u').replace(/ph/g, 'f').replace(/([bcdgjkst])h/g, '$1').replace(/w/g, 'v').replace(/z/g, 'j').replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1').replace(/(?<=.)a/g, '');

/** Reads places.txt. Its first two lines are the time zones and regions that the other lines point to. */
export function parsePlaces(file: string): PlaceList {
  const [zones = '', regions = '', ...lines] = file.trimEnd().split('\n');
  const zone = zones.split('|');
  const region = regions.split('|');
  return {
    entries: lines.map((line) => {
      const [name = '', r, latitude, longitude, z, population, others] = line.split('|');
      const keys = [name.replace(/ \((near|[\d.]+ km from) .*\)$/, ''), ...(others ? others.split(';') : [])].map(plain);
      return {
        label: r ? `${name}, ${region[Number(r)]}` : name,
        latitude: Number(latitude), longitude: Number(longitude), timeZone: zone[Number(z)]!, population: Number(population), keys,
        // Worked out at the first search, so that loading the list does not freeze a slow phone.
        get sounds() { const sounds = keys.map(sound); Object.defineProperty(this, 'sounds', { value: sounds }); return sounds; },
      };
    }),
  };
}

/** Splits "Bilaspur, Himachal" into the name and the part of the label that must follow it. */
function split(typed: string): { name: string; within: string } {
  const [name = '', ...rest] = typed.split(',');
  return { name: plain(name), within: plain(rest.join('')) };
}
const SHORT: Record<string, string> = { uk: 'unitedkingdom', us: 'unitedstates', usa: 'unitedstates', uae: 'unitedarabemirates' };
const inRegion = (e: Entry, within: string): boolean => !within || plain(e.label.slice(e.label.indexOf(',') + 1)).includes(SHORT[within] ?? within);

/** True if one added, missing or wrong letter separates the two. */
function nearly(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1);
}

/** Best matches first: any of its names in full, then names that start this way, then similar-sounding ones. Bigger places come first within each. */
export function searchPlaces(list: PlaceList, typed: string, limit = 8): Place[] {
  const { name, within } = split(typed);
  if (name.length < 2) return [];
  const heard = sound(name);
  const ranks: Entry[][] = [[], [], [], []];
  for (const e of list.entries) {
    const rank = e.keys.includes(name) ? 0 : e.keys.some((k) => k.startsWith(name)) ? 1
      : heard.length >= 2 && e.sounds.includes(heard) ? 2 : heard.length >= 3 && e.sounds.some((k) => k.startsWith(heard)) ? 3 : -1;
    if (rank >= 0 && inRegion(e, within)) ranks[rank]!.push(e);
  }
  const found = ranks.flat();
  // Only when nothing else fits, allow for a typing mistake.
  if (found.length === 0 && heard.length >= 5) found.push(...list.entries.filter((e) => e.sounds.some((k) => nearly(k, heard)) && inRegion(e, within)));
  return found.slice(0, limit);
}

/** How much bigger one place must be before its bare name means it. */
const OBVIOUS = 20;

/** The place someone clearly means by typing its full name, or null if they should choose from the list. */
export function exactPlace(list: PlaceList, typed: string): Place | null {
  const { name, within } = split(typed);
  // Biggest first. Old names count too, or Calcutta would mean a small town in South Africa.
  const [first, second] = list.entries.filter((e) => e.keys.includes(name) && inRegion(e, within));
  return first && (!second || first.population > second.population * OBVIOUS) ? first : null;
}
