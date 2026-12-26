/** Makes, opens and deletes private links, and remembers in this browser the ones made here. */
import { lock, unlock } from './lock.ts';
import { readShared, type Shared } from './shared.ts';

const KEY = 'kundli-kyun:links:1';
export interface Link { id: string; key: string; code: string; expires: string; names: readonly string[] }

export function loadLinks(): Link[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? (saved as Link[]).filter((l) => l && l.id && l.key && l.code && Array.isArray(l.names) && Date.parse(l.expires) > Date.now()) : [];
  } catch { return []; }
}
function saveLinks(links: Link[]): void {
  try { if (links.length) localStorage.setItem(KEY, JSON.stringify(links)); else localStorage.removeItem(KEY); } catch { /* not remembered */ }
}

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
  saveLinks([link, ...loadLinks()]);
  return link;
}
export async function deleteLink({ id, code }: Link): Promise<void> {
  await call('DELETE', { id, code });
  saveLinks(loadLinks().filter((l) => l.id !== id));
}

/** Deletes the links made for one person or for couples. One that cannot be deleted now stays listed, and expires by itself. */
export const deleteLinks = async (people: 1 | 2): Promise<void> => {
  for (const l of loadLinks().filter((l) => l.names.length === people)) await deleteLink(l).catch(() => { /* still listed */ });
};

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
