import { useState } from 'react';
import { address, deleteLink, makeLink, type Link } from '../share/links.ts';
import type { Shared } from '../share/shared.ts';

const day = (t: string) => new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'long' });

export function ShareLink({ shared, shows }: { shared: Shared; shows: string }) {
  // Only the links made from this report. A new report starts with none.
  const [links, setLinks] = useState<Link[]>([]);
  const [made, setMade] = useState<Shared | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const run = async (action: () => Promise<string>, failed: string) => {
    setBusy(true);
    setMessage('');
    try { setMessage(await action()); } catch (e) { console.error(e); setMessage(failed); }
    setBusy(false);
  };
  const make = () => run(async () => { const link = await makeLink(shared); setLinks((all) => [link, ...all]); setMade(shared); return 'The link is ready.'; }, 'The link could not be made. Check your connection and try again.');
  const remove = (l: Link) => run(async () => { await deleteLink(l); setLinks((all) => all.filter((x) => x !== l)); setMade(null); return 'The link is deleted. It no longer opens.'; }, 'The link could not be deleted. Check your connection and try again.');
  const copy = (l: Link) => run(async () => { await navigator.clipboard.writeText(address(l)); return 'Copied.'; }, 'The link could not be copied. Press and hold it to copy.');

  return (
    <section className="band pale save" aria-labelledby="link">
      <h2 id="link">Share a private link</h2>
      <p className="lead">{shows}</p>
      <p className="aside">Nothing here is saved in this browser, so a link or a PDF is the only way to come back to it. The link is locked before it leaves this device, and nobody can open it without the link. Anyone who has the link can see it, so choose who you send it to. It stops working after 30 days. To delete it sooner, open it in this browser.</p>
      {made !== shared && <div className="actions"><button type="button" className="button gold" disabled={busy} onClick={make}>Make a link</button></div>}
      <p className="form-status" role="status">{message}</p>
      {links.length > 0 && (
        <ul className="links" aria-label="Your links">
          {links.map((l) => (
            <li key={l.id}>
              <p><strong>{l.names.join(' and ')}</strong><small>until {day(l.expires)}</small></p>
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
