import { useMemo, useState } from 'react';
import type { Reading } from '../report/reading.ts';
import { address, deleteLink, loadLinks, makeLink, type Link } from '../share/links.ts';
import { toShared } from '../share/shared.ts';

const day = (t: string) => new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'long' });

export function ShareLink({ reading }: { reading: Reading }) {
  const [links, setLinks] = useState(loadLinks);
  const [made, setMade] = useState<Reading | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const shared = useMemo(() => toShared(reading), [reading]);

  const run = async (action: () => Promise<string>, failed: string) => {
    setBusy(true);
    setMessage('');
    try { setMessage(await action()); } catch (e) { console.error(e); setMessage(failed); }
    setLinks(loadLinks());
    setBusy(false);
  };
  const make = () => run(async () => { await makeLink(shared); setMade(reading); return 'The link is ready.'; }, 'The link could not be made. Check your connection and try again.');
  const remove = (l: Link) => run(async () => { await deleteLink(l); setMade(null); return 'The link is deleted. It no longer opens.'; }, 'The link could not be deleted. Check your connection and try again.');
  const copy = (l: Link) => run(async () => { await navigator.clipboard.writeText(address(l)); return 'Copied.'; }, 'The link could not be copied. Press and hold it to copy.');

  return (
    <section className="band pale save" aria-labelledby="link">
      <h2 id="link">Share a private link</h2>
      <p className="lead">It shows your names, the score, the doshas and your biggest differences. Birth details, charts and each person’s reading are left out.</p>
      <p className="aside">The match is locked before it leaves this device, and only the link can open it. Anyone who has the link can see it, so choose who you send it to. It stops working after 30 days.</p>
      {made !== reading && <div className="actions"><button type="button" className="button gold" disabled={busy} onClick={make}>Make a link</button></div>}
      <p className="form-status" role="status">{message}</p>
      {links.length > 0 && (
        <ul className="links" aria-label="Your links">
          {links.map((l) => (
            <li key={l.id}>
              <p><strong>{l.names[0]} and {l.names[1]}</strong><small>until {day(l.expires)}</small></p>
              <a href={address(l)}>{address(l)}</a>
              <div className="actions">
                {'share' in navigator && <button type="button" className="button gold" onClick={() => { navigator.share({ url: address(l) }).catch(() => { /* closed without sharing */ }); }}>Share</button>}
                <button type="button" className="button plain" disabled={busy} onClick={() => copy(l)}>Copy</button>
                <button type="button" className="button plain" disabled={busy} onClick={() => remove(l)}>Delete link</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
