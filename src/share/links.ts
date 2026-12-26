/** Makes, opens and deletes private links. This browser keeps only what it needs to delete the ones made here. */
import { lock, unlock } from './lock.ts';
import { readShared, type Shared } from './shared.ts';

const KEY = 'kundli-kyun:links:2';
/** Kept the whole link and the names. */
const OLD_KEY = 'kundli-kyun:links:1';
/** Enough to delete a link, but not to open it or tell whose it is. */
interface Ticket { id: string; code: string; expires: string }
export interface Link extends Ticket { key: string; names: readonly string[] }

function loadTickets(): Ticket[] {
  try {
    const kept = [KEY, OLD_KEY].flatMap((k) => { const v: unknown = JSON.parse(localStorage.getItem(k) ?? '[]'); return Array.isArray(v) ? (v as Ticket[]) : []; });
    return kept.filter((t) => t && t.id && t.code && Date.parse(t.expires) > Date.now()).map(({ id, code, expires }) => ({ id, code, expires }));
  } catch { return []; }
}
function saveTickets(tickets: Ticket[]): void {
  try {
    if (tickets.length) localStorage.setItem(KEY, JSON.stringify(tickets)); else localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
  } catch { /* the link can only be deleted before this page closes */ }
}
/** Drops expired tickets, and the names and keys that earlier versions kept. */
export const tidyLinks = (): void => saveTickets(loadTickets());

export const address = (l: Pick<Link, 'id' | 'key'>): string => `${window.location.origin}/s#${l.id}.${l.key}`;

async function call(method: string, input: unknown): Promise<Record<string, string>> {
  const r = await fetch('/api/share', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  if (!r.ok) throw new Error(`Private link: ${r.status}`);
  return r.json();
}

export async function makeLink(shared: Shared): Promise<Link> {
  const { body, key } = await lock(shared);
  const { id, code, expires } = await call('POST', { body });
  if (!id || !code || !expires) throw new Error('Private link: incomplete reply');
  const link = { id, key, code, expires, names: shared.kind === 'one' ? [shared.name] : shared.names };
  saveTickets([{ id, code, expires }, ...loadTickets()]);
  return link;
}
export async function deleteLink({ id, code }: Pick<Ticket, 'id' | 'code'>): Promise<void> {
  await call('DELETE', { id, code });
  saveTickets(loadTickets().filter((t) => t.id !== id));
}
/** The ticket for the link in the address, if it was made in this browser. */
export const ticketFor = (fragment: string): Ticket | null => loadTickets().find((t) => fragment.startsWith(`#${t.id}.`)) ?? null;

export type Opened = { status: 'ready'; shared: Shared; expires: string } | { status: 'gone' | 'broken' | 'failed' };
export async function openLink(fragment: string, signal: AbortSignal): Promise<Opened> {
  const [, id, key] = /^#([\w-]{22})\.([\w-]{43})$/.exec(fragment) ?? [];
  if (!id || !key) return { status: 'broken' };
  let reply: { body: string; expires: string };
  try {
    const r = await fetch(`/api/share?id=${id}`, { signal });
    if (r.status === 404) return { status: 'gone' };
    if (!r.ok) return { status: 'failed' };
    reply = await r.json();
  } catch { return { status: 'failed' }; }
  try {
    const shared = readShared(await unlock(reply.body, key));
    return shared ? { status: 'ready', shared, expires: reply.expires } : { status: 'broken' };
  } catch { return { status: 'broken' }; }
}
