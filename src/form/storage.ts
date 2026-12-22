/** Birth details are kept in this browser only. Nothing here talks to a server. */
import type { Person } from '../content/sample.ts';
import { EMPTY, check, type Details } from './details.ts';

const KEY = 'kundli-kyun:couple:2';
/** Saved before places came from a searchable list. Removed on sight, so nothing is left behind. */
const OLD_KEY = 'kundli-kyun:couple:1';
export interface Couple { form: [Details, Details]; people: [Person, Person] }

export function toCouple(form: [Details, Details]): Couple | null {
  const bride = check(form[0], 'Bride');
  const groom = check(form[1], 'Groom');
  return 'person' in bride && 'person' in groom ? { form, people: [bride.person, groom.person] } : null;
}

/** Null when there is nothing saved, or it cannot be read or used. */
export function loadCouple(): Couple | null {
  try {
    localStorage.removeItem(OLD_KEY);
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!Array.isArray(saved) || saved.length !== 2) return null;
    const clean = (x: Partial<Details> | null): Details =>
      Object.fromEntries(Object.entries(EMPTY).map(([k, empty]) => { const v = x?.[k as keyof Details]; return [k, typeof v === typeof empty ? v : empty]; })) as unknown as Details;
    return toCouple([clean(saved[0]), clean(saved[1])]);
  } catch { return null; }
}
/** Private windows can refuse storage. The match still works, it just is not remembered. */
export function saveCouple(form: [Details, Details]): void {
  try { localStorage.setItem(KEY, JSON.stringify(form)); } catch { /* not remembered */ }
}
export function deleteCouple(): void {
  try { localStorage.removeItem(KEY); } catch { /* nothing was saved */ }
}
