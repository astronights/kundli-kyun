import { useEffect, useState } from 'react';

type State = { step: 'idle' | 'working' | 'failed' } | { step: 'ready'; file: File; url: string };
const IDLE: State = { step: 'idle' };

interface Props {
  /** What the PDF is of. One already made is dropped when this changes. */
  of: unknown;
  lead: string;
  /** The tick box that adds everything private, and what to know about it. */
  full: string; fullNote: string;
  renamed: string | false;
  /** Loads the PDF code itself, which is large, so only when asked for. */
  make: (full: boolean) => Promise<{ name: string; body: Blob }>;
}

/** Makes the PDF, then offers to share or download it. Two steps, because phones only allow sharing straight after a tap. */
export function SaveReport({ of, lead, full, fullNote, renamed, make }: Props) {
  const [everything, setEverything] = useState(false);
  const [state, setState] = useState<State>(IDLE);
  useEffect(() => { setState(IDLE); }, [of, everything]);
  useEffect(() => (state.step === 'ready' ? () => URL.revokeObjectURL(state.url) : undefined), [state]);

  const start = async () => {
    setState({ step: 'working' });
    try {
      const { name, body } = await make(everything);
      const file = new File([body], name, { type: 'application/pdf' });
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
      <p className="lead">{lead}</p>
      <label className="check"><input type="checkbox" checked={everything} disabled={state.step === 'working'} onChange={(e) => setEverything(e.target.checked)} />{full}</label>
      <p className="aside">{fullNote}</p>
      {renamed && <p className="aside">{renamed}</p>}
      <div className="actions">
        {state.step !== 'ready' && <button type="button" className="button gold" disabled={state.step === 'working'} onClick={start}>{state.step === 'working' ? 'Making the PDF…' : 'Make the PDF'}</button>}
        {canShare && <button type="button" className="button gold" onClick={() => { navigator.share({ files: [state.file] }).catch(() => { /* closed without sharing */ }); }}>Share the PDF</button>}
        {state.step === 'ready' && <a className={canShare ? 'button plain' : 'button gold'} href={state.url} download={state.file.name}>Download the PDF</a>}
      </div>
      <p className="form-status" role="status">{state.step === 'ready' ? 'The PDF is ready.' : state.step === 'failed' ? 'The PDF could not be made. Check your connection and try again.' : ''}</p>
    </section>
  );
}
