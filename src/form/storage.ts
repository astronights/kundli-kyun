/** Birth details are kept in this browser only. Nothing here talks to a server. */
import type { Person } from '../content/sample.ts';
import { EMPTY, check, type Details } from './details.ts';

const COUPLE = 'kundli-kyun:couple:2';
const ONE = 'kundli-kyun:one:1';
/** Saved before places came from a searchable list. Removed on sight, so nothing is left behind. */
const OLD_KEY = 'kundli-kyun:couple:1';
export interface Couple { form: [Details, Details]; people: [Person, Person] }
export interface One { form: Details; person: Person }

/** Null when there is nothing saved, or it cannot be read. */
function read(key: string, count: number): Details[] | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!Array.isArray(saved) || saved.length !== count) return null;
    return saved.map((x: Partial<Details> | null) =>
      Object.fromEntries(Object.entries(EMPTY).map(([k, empty]) => { const v = x?.[k as keyof Details]; return [k, typeof v === typeof empty ? v : empty]; })) as unknown as Details);
  } catch { return null; }
}
/** Private windows can refuse storage. The results still work, they just are not remembered. */
const write = (key: string, form: Details[]): void => { try { localStorage.setItem(key, JSON.stringify(form)); } catch { /* not remembered */ } };
const forget = (key: string): void => { try { localStorage.removeItem(key); } catch { /* nothing was saved */ } };

export function loadCouple(): Couple | null {
  forget(OLD_KEY);
  const [a, b] = read(COUPLE, 2) ?? [];
  if (!a || !b) return null;
  const bride = check(a, 'Bride');
  const groom = check(b, 'Groom');
  return 'person' in bride && 'person' in groom ? { form: [a, b], people: [bride.person, groom.person] } : null;
}
export const saveCouple = (form: Couple['form']): void => write(COUPLE, form);
export const deleteCouple = (): void => forget(COUPLE);

/** Used when the name is left empty. */
export const ME = 'This kundli';
export function loadOne(): One | null {
  const [form] = read(ONE, 1) ?? [];
  const found = form && check(form, ME, undefined, false);
  return found && 'person' in found ? { form, person: found.person } : null;
}
export const saveOne = (form: Details): void => write(ONE, [form]);
export const deleteOne = (): void => forget(ONE);

/**
 * "Match with someone" opens /match?as=bride or /match?as=groom. This fills that side of the form from the
 * one-person kundli and tidies the address. A couple already saved stays until the new form is sent.
 */
export function takeDraft(): Couple['form'] | null {
  const as = new URLSearchParams(window.location.search).get('as');
  if (as === null) return null;
  window.history.replaceState(null, '', window.location.pathname);
  const me = loadOne()?.form;
  return !me ? null : as === 'groom' ? [EMPTY, me] : [me, EMPTY];
}
