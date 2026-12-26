import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { kootaValues, KOOTA_NAMES, KOOTA_SOURCE, vashyaNote, verdict } from '../content/en.ts';
import { SAMPLE, type Person } from '../content/sample.ts';
import { at, type KootaResult } from '../engine/index.ts';
import { deleteCouple, loadCouple, saveCouple, takeDraft, type Couple } from '../form/storage.ts';
import { fileName, printable } from '../report/names.ts';
import { points, rangeText, rolesText, readCouple, type Dosha as DoshaResult, type Pair, type Unknown } from '../report/reading.ts';
import type { Comparison } from '../rules/couple.ts';
import { text } from '../rules/texts.ts';
import type { RulesResponse, Texts } from '../rules/types.ts';
import { deleteLinks } from '../share/links.ts';
import { toShared } from '../share/shared.ts';
import { DetailsForm } from './DetailsForm.tsx';
import { Marigold } from './Marigold.tsx';
import { Knot, SectionBreak } from './ornaments.tsx';
import { SaveReport } from './SaveReport.tsx';
import { Charts, Dashas, Loading, Page, Themes } from './sections.tsx';
import { ShareLink } from './ShareLink.tsx';
import { useForm } from './useForm.ts';

export function Sample() {
  return <Page><Loaded people={SAMPLE} actions={<a className="button gold" href="/match">Match two kundlis</a>} note="A sample couple" /></Page>;
}

const STORE = {
  load: () => { const draft = takeDraft(); return { saved: draft ? null : loadCouple(), draft }; },
  save: (c: Couple) => saveCouple(c.form),
  remove: () => { deleteCouple(); void deleteLinks(2); },
};

export function Match() {
  const { saved, draft, editing, go, done, remove } = useForm(STORE);
  if (saved === null || editing) {
    return (
      <Page>
        <DetailsForm title="Two kundlis, one match" button="Match kundlis" roles={['Bride', 'Groom']} adults initial={saved?.form ?? draft}
          onDelete={saved ? remove : null} onDone={(form, [bride, groom]) => done({ form: form as Couple['form'], people: [bride!, groom!] })} />
      </Page>
    );
  }
  return (
    <Page>
      <Loaded people={saved.people} actions={<>
        <button type="button" className="button gold" onClick={() => go(true)}>Edit details</button>
        <button type="button" className="button plain" onClick={remove}>Delete details</button>
      </>} />
    </Page>
  );
}

interface View { people: Pair<Person>; actions: ReactNode; note?: string }

function Loaded(view: View) {
  return <Loading>{(data) => <Results {...view} data={data} />}</Loading>;
}

const printableCouple = (people: Pair<Person>) => ({
  renamed: people.some((p) => !printable(p.name)), people: people.map((p, i) => (printable(p.name) ? p : { ...p, name: i ? 'Groom' : 'Bride' })) as Pair<Person>,
});

function Results({ people, data, actions, note }: View & { data: RulesResponse }) {
  const reading = useMemo(() => readCouple(people, data), [people, data]);
  const { names, charts, match, themes, comparisons, now, unknown } = reading;
  const shared = useMemo(() => toShared(reading), [reading]);
  const pdf = useMemo(() => printableCouple(people), [people]);
  return (
    <>
      <Score names={names} kootas={match.kootas.map((k) => ({ ...k, values: kootaValues(k) }))} total={match.total} texts={data.texts} note={note} unknown={unknown} />
      <Doshas doshas={reading.doshas} />
      <Themes title="Each person" names={names} themes={themes} charts={charts} />
      <SectionBreak />
      <Differences names={names} comparisons={comparisons} />
      <Dashas names={names} charts={charts} now={now} texts={data.texts} />
      <Charts names={names} charts={charts} />
      {!note && <ShareLink shared={shared} shows="It shows your names, the score, the doshas and your biggest differences. Birth details, charts and each person’s reading are left out." />}
      <SaveReport of={reading} lead="The score, the doshas and every reason, ready to print or send. It is made on this device, and you choose who gets it."
        full="Include birth details and charts" fullNote="A pandit will need these. Leave them out if the PDF may be forwarded, because a chart can be used to work out a birth date."
        renamed={pdf.renamed && 'The PDF can only print names in English or Hindi letters, so it says “Bride” or “Groom” instead.'}
        make={async (details) => { const r = readCouple(pdf.people, data); return { name: fileName(r.names), body: await (await import('../report/CoupleReport.tsx')).makePdf(r, details) }; }} />
      <div className="band actions">{actions}</div>
    </>
  );
}

interface KootaRow { id: KootaResult['id']; max: number; points: number; values?: [string, string] }
export function Score({ names, kootas, total, texts, note, unknown }: { names: Pair<string>; kootas: KootaRow[]; total: number; texts: Texts; note?: string; unknown: Unknown | null }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const disputed = vashyaNote(kootas, kootas.find((k) => k.id === 'vashya')?.values ?? [], total);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <section className="score band">
      <h1 className="couple" ref={heading} tabIndex={-1}><span>{names[0]}</span><Knot /><span className="visually-hidden"> and </span><span>{names[1]}</span></h1>
      {rolesText(names) && <p className="sample">{rolesText(names)}</p>}
      {note && <p className="sample">{note}</p>}
      <div className="score-grid">
        <div>
          <Marigold kootas={kootas} total={total} />
          <p className="verdict">{verdict(total)}</p>
          {unknown && (
            <div className="unknown">
              {unknown.notes.map((n, i) => <p key={i}><strong>{n.name}’s birth time is not known.</strong> {n.text}</p>)}
              <p>{rangeText(unknown)}</p>
            </div>
          )}
        </div>
        <ol className="kootas">
          {kootas.map((k) => (
            <li key={k.id}>
                <div className="koota"><h2>{KOOTA_NAMES[k.id]}<small>{text(texts, `koota.${k.id}.title`)}</small></h2><b>{points(k.points)}<span> of {k.max}</span></b></div>
                <p>{text(texts, `koota.${k.id}.about`)}</p>
                {k.values && <p className="values">{k.values[0] === k.values[1] ? `Both: ${k.values[0]}` : `${names[0]}: ${k.values[0]} · ${names[1]}: ${k.values[1]}`}</p>}
                {k.id === 'vashya' && disputed && <p>{disputed}</p>}
              </li>
          ))}
        </ol>
      </div>
      <p className="source">{KOOTA_SOURCE.before}<a href={KOOTA_SOURCE.url}>{KOOTA_SOURCE.name}</a>{KOOTA_SOURCE.after}</p>
    </section>
  );
}

function Doshas({ doshas }: { doshas: DoshaResult[] }) {
  return (
    <section className="band" aria-labelledby="doshas">
      <h2 id="doshas">Doshas</h2>
      <p className="lead">The three checks families ask about first, with every exception found and the text it comes from.</p>
      <div className="columns three">
        {doshas.map((d) => (
          <div key={d.name} className="dosha">
            <h3>{d.name} dosha</h3><p className="state">{d.state}</p>
            {d.lines.map((l, i) => <p key={i}>{l.lead && <strong>{l.lead} </strong>}{l.text}</p>)}
            <p className="source">Source: <a href={d.source.url}>{d.source.text}</a></p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Differences({ names, comparisons }: { names: Pair<string>; comparisons: Comparison[] }) {
  return (
    <section className="band" aria-labelledby="together">
      <h2 id="together">Where you differ</h2>
      <p className="lead">Biggest gap first, each with a question worth talking through.</p>
      {comparisons.map((c) => (
        <div key={c.theme.id} className="difference">
          <div>
            <h3>{c.theme.name}</h3>
            {c.kind !== 'unclear' && names.map((name, i) => (
              <div key={i} className={`duo person-${i}`}><span>{name}</span><div className="meter" role="img" aria-label={`Stronger than ${at(c.percentiles, i)}% of charts`}><i style={{ width: `${at(c.percentiles, i)}%` }} /></div></div>
            ))}
          </div>
          <div><p>{c.text}</p><p className="ask">{c.ask}</p></div>
        </div>
      ))}
    </section>
  );
}
