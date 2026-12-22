/** Locks and unlocks a shared match in the browser, with AES-256-GCM and a new key for every link. */
const bytes = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const letters = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const IV = 12;

export async function lock(value: unknown): Promise<{ body: string; key: string }> {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(IV));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
  const locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(value))));
  const body = new Uint8Array(IV + locked.length);
  body.set(iv);
  body.set(locked, IV);
  return { body: letters(body), key: letters(raw) };
}

/** Throws if the key is wrong or the text was changed. */
export async function unlock(body: string, key: string): Promise<unknown> {
  const all = bytes(body);
  const k = await crypto.subtle.importKey('raw', bytes(key), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, IV) }, k, all.slice(IV))));
}
