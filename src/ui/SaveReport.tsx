import { useEffect, useMemo, useState } from 'react';
import { fileName, printable } from '../report/names.ts';
import { readCouple, type Pair, type Reading } from '../report/reading.ts';
import type { Person } from '../content/sample.ts';
import type { RulesResponse } from '../rules/types.ts';

type State = { step: 'idle' | 'working' | 'failed' } | { step: 'ready'; file: File; url: string };
const IDLE: State = { step: 'idle' };

/** Makes the PDF, then offers to share or download it. Two steps, because phones only allow sharing straight after a tap. */
export function SaveReport({ people, data }: { people: Pair<Person>; data: RulesResponse }) {
  const [details, setDetails] = useState(false);
  const [state, setState] = useState<State>(IDLE);
  const reading = useMemo<Reading>(() => readCouple(people.map((p, i) => (printable(p.name) ? p : { ...p, name: i ? 'Groom' : 'Bride' })) as Pair<Person>, data), [people, data]);
  const renamed = people.some((p) => !printable(p.name));
  useEffect(() => { setState(IDLE); }, [reading, details]);
  useEffect(() => (state.step === 'ready' ? () => URL.revokeObjectURL(state.url) : undefined), [state]);

  const make = async () => {
    setState({ step: 'working' });
    try {
      const { makePdf } = await import('../report/CoupleReport.tsx'); // Large, so only loaded when asked for.
      const file = new File([await makePdf(reading, details)], fileName(reading.names), { type: 'application/pdf' });
      setState({ step: 'ready', file, url: URL.createObjectURL(file) });
    } catch (e) {
      console.error(e);
      setState({ step: 'failed' });
    }
  };
  const canShare = state.step === 'ready' && navigator.canShare?.({ files: [state.file] });
  return (
    <section className="band save" aria-labelledby="save">
      <h2 id="save">Share as a PDF</h2>
      <p className="lead">The score, the doshas and every reason, ready to print or send. It is made on this device, and you choose who gets it.</p>
      <label className="check"><input type="checkbox" checked={details} disabled={state.step === 'working'} onChange={(e) => setDetails(e.target.checked)} />Include birth details and charts</label>
      <p className="aside">A pandit will need these. Leave them out if the PDF may be forwarded, because a chart can be used to work out a birth date.</p>
      {renamed && <p className="aside">The PDF can only print names in English or Hindi letters, so it says “Bride” or “Groom” instead.</p>}
      <div className="actions">
        {state.step !== 'ready' && <button type="button" className="button gold" disabled={state.step === 'working'} onClick={make}>{state.step === 'working' ? 'Making the PDF…' : 'Make the PDF'}</button>}
        {canShare && <button type="button" className="button gold" onClick={() => { navigator.share({ files: [state.file] }).catch(() => { /* closed without sharing */ }); }}>Share the PDF</button>}
        {state.step === 'ready' && <a className={canShare ? 'button plain' : 'button gold'} href={state.url} download={state.file.name}>Download the PDF</a>}
      </div>
      <p className="form-status" role="status">{state.step === 'ready' ? 'The PDF is ready.' : state.step === 'failed' ? 'The PDF could not be made. Check your connection and try again.' : ''}</p>
    </section>
  );
}
