import { useEffect, useState } from 'react';
import { DOSHA_SOURCES } from '../content/en.ts';
import { comparisonText } from '../rules/couple.ts';
import { KOOTA_IDS, text } from '../rules/texts.ts';
import type { RulesResponse } from '../rules/types.ts';
import { deleteLink, openLink, ticketFor, type Opened } from '../share/links.ts';
import { MAX, type SharedCouple } from '../share/shared.ts';
import { Score } from './Match.tsx';
import { Loading, Page } from './sections.tsx';
import { HighlightsPage } from './Mine.tsx';

const PROBLEMS = {
  gone: 'This link has expired or was deleted. Ask the person who sent it for a new one.',
  broken: 'This link is not complete. Ask the person who sent it to copy the whole link and send it again.',
  failed: 'The match could not be loaded. Check your connection and try again.',
};

/** What someone sees when they open a private link. */
export function SharedMatch() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let abort = new AbortController();
    const open = () => {
      abort.abort();
      const mine = abort = new AbortController();
      setOpened(null);
      openLink(window.location.hash, mine.signal).then((o) => { if (!mine.signal.aborted) setOpened(o); });
    };
    open();
    window.addEventListener('hashchange', open); // A second link pasted into the same tab.
    return () => { abort.abort(); window.removeEventListener('hashchange', open); };
  }, [attempt]);
  if (!opened) return <Page><p className="band notice" role="status">Opening the match…</p></Page>;
  if (opened.status !== 'ready') {
    return (
      <Page>
        <div className="band notice" role="alert">
          <p>{PROBLEMS[opened.status]}</p>
          {opened.status === 'failed' ? <button type="button" className="button gold" onClick={() => setAttempt((n) => n + 1)}>Try again</button> : <a className="button gold" href="/match">Match two kundlis</a>}
        </div>
      </Page>
    );
  }
  return (
    <Page>
      <Loading>{(data) => (opened.shared.kind === 'one' ? <HighlightsPage highlights={opened.shared} data={data} /> : <Compared shared={opened.shared} data={data} />)}</Loading>
      <DeleteLink onDeleted={() => setOpened({ status: 'gone' })} />
    </Page>
  );
}

/** Only for whoever made the link, in the browser they made it in. */
function DeleteLink({ onDeleted }: { onDeleted: () => void }) {
  const [ticket] = useState(() => ticketFor(window.location.hash));
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!ticket) return null;
  const remove = async () => {
    setBusy(true);
    setFailed(false);
    try { await deleteLink(ticket); onDeleted(); } catch (e) { console.error(e); setFailed(true); setBusy(false); }
  };
  return (
    <section className="band pale save" aria-labelledby="yours">
      <h2 id="yours">You made this link</h2>
      <p className="lead">Delete it and it stops opening for everyone.</p>
      <div className="actions"><button type="button" className="button plain" disabled={busy} onClick={remove}>Delete link</button></div>
      <p className="form-status" role="alert">{failed && 'The link could not be deleted. Check your connection and try again.'}</p>
    </section>
  );
}

function Compared({ shared, data }: { shared: SharedCouple; data: RulesResponse }) {
  const { names, unknown } = shared;
  const { texts } = data;
  const kootas = KOOTA_IDS.map((id, i) => ({ id, max: MAX[id], points: shared.points[i]! }));
  // The rules may have changed since the link was made, so a theme that has gone is left out.
  const differences = shared.differences.flatMap((d) => { const theme = data.themes.find((t) => t.id === d.theme); return theme ? [{ ...d, theme }] : []; });
  return (
    <>
      <Score names={names} kootas={kootas} total={shared.points.reduce((a, b) => a + b, 0)} texts={texts} note="Shared with you"
        unknown={unknown && { notes: names.flatMap((name, i) => (unknown.who[i] ? [{ name, text: '' }] : [])), low: unknown.low, high: unknown.high }} />
      <section className="band" aria-labelledby="doshas">
        <h2 id="doshas">Doshas</h2>
        <p className="lead">The three checks families ask about first.</p>
        <div className="columns three">
          {(['Mangal', 'Nadi', 'Bhakoot'] as const).map((name, i) => (
            <div key={name} className="dosha">
              <h3>{name} dosha</h3><p className="state">{shared.doshas[i]}</p>
              <p className="source">Source: <a href={DOSHA_SOURCES[name].url}>{DOSHA_SOURCES[name].text}</a></p>
            </div>
          ))}
        </div>
      </section>
      <section className="band pale" aria-labelledby="together">
        <h2 id="together">Where you differ most</h2>
        <p className="lead">{differences.length ? 'Biggest first, each with a question worth talking through.' : 'No theme shows a big difference.'}</p>
        {differences.map(({ theme, kind, more }) => (
          <div key={theme.id} className="difference">
            <h3>{theme.name}</h3>
            <div><p>{comparisonText(texts, theme.id, kind, more, names)}</p><p className="ask">{text(texts, `couple.${theme.id}.ask`)}</p></div>
          </div>
        ))}
      </section>
      <div className="band actions"><a className="button gold" href="/match">Match two kundlis</a></div>
    </>
  );
}
