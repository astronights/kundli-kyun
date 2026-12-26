import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { NAKSHATRAS, PLANET_NAMES, SIGNS, at, dashaAt } from '../engine/index.ts';
import { deleteOne, loadOne, saveOne, type One } from '../form/storage.ts';
import { oneFileName, printable } from '../report/names.ts';
import { day, readPerson, type PersonReading } from '../report/reading.ts';
import type { RulesResponse } from '../rules/types.ts';
import { deleteLinks } from '../share/links.ts';
import { canLink, toHighlights, type Highlights } from '../share/shared.ts';
import { DetailsForm } from './DetailsForm.tsx';
import { SaveReport } from './SaveReport.tsx';
import { Charts, Dashas, Loading, Page, Themes } from './sections.tsx';
import { ShareLink } from './ShareLink.tsx';
import { useForm } from './useForm.ts';

const STORE = {
  load: () => ({ saved: loadOne() }),
  save: (x: One) => saveOne(x.form),
  remove: () => { deleteOne(); void deleteLinks(1); },
};

export function Mine() {
  const { saved, editing, go, done, remove } = useForm(STORE);
  if (saved === null || editing) {
    return (
      <Page>
        <DetailsForm title="My kundli" button="See the kundli" roles={['Birth details']} adults={false} initial={saved && [saved.form]}
          onDelete={saved ? remove : null} onDone={([form], [person]) => done({ form: form!, person: person! })} />
      </Page>
    );
  }
  return (
    <Page>
      <Loading>{(data) => <Results one={saved} data={data} actions={<>
        <button type="button" className="button gold" onClick={() => go(true)}>Edit details</button>
        <button type="button" className="button plain" onClick={remove}>Delete details</button>
      </>} />}</Loading>
    </Page>
  );
}

function Results({ one: { person }, data, actions }: { one: One; data: RulesResponse; actions: ReactNode }) {
  const reading = useMemo(() => readPerson(person, data), [person, data]);
  const highlights = useMemo(() => toHighlights(reading), [reading]);
  const { name, chart, themes, strongest, mangal, now, texts } = reading;
  const names = [name];
  const running = dashaAt(chart.dashas, now);
  const renamed = !printable(name);
  return (
    <>
      <Hero name={name}>
        <dl className="glance">
          <div><dt>Ascendant</dt><dd>{chart.ascendant === null ? 'Needs a birth time' : at(SIGNS, chart.firstSign)}</dd></div>
          <div><dt>Moon sign</dt><dd>{at(SIGNS, chart.sign.Mo)}</dd></div>
          <div><dt>Birth star</dt><dd>{at(NAKSHATRAS, chart.nakshatra)}<small>quarter {chart.pada}</small></dd></div>
          {running && <div><dt>Current period</dt><dd>{PLANET_NAMES[running.maha.planet]}<small>until {day(running.maha.end, person.timeZone)}</small></dd></div>}
        </dl>
        {reading.unknown && <p className="unknown"><strong>The birth time is not known.</strong> {reading.unknown} Positions are for noon.</p>}
      </Hero>
      <Strongest title="What stands out" themes={strongest.map((t) => t.theme)} />
      <Charts names={names} charts={[chart]} />
      <Themes title="All the themes" names={names} themes={[themes]} charts={[chart]} />
      {mangal && (
        <section className="band" aria-labelledby="mangal">
          <h2 id="mangal">Mangal dosha</h2>
          <p className="state">{mangal.state}</p>
          {mangal.lines.map((l) => <p key={l.lead}><strong>{l.lead}</strong> {l.text}</p>)}
          <p className="source">Source: <a href={mangal.source.url}>{mangal.source.text}</a></p>
        </section>
      )}
      <Dashas names={names} charts={[chart]} now={now} texts={texts}><Periods reading={reading} /></Dashas>
      {canLink(person) && (
        <section className="band match-with" aria-labelledby="with">
          <h2 id="with">Match with someone</h2>
          <p className="lead">These details are filled in for you. Two of the eight checks depend on which side they go on.</p>
          <div className="actions"><a className="button gold" href="/match?as=bride">Match as the bride</a><a className="button gold" href="/match?as=groom">Match as the groom</a></div>
        </section>
      )}
      {canLink(person) && <ShareLink shared={highlights} shows="It shows the name, the Moon sign and up to three themes that stand out. Birth details, charts, dates and reasons are left out." />}
      <SaveReport of={reading} lead="The highlights, ready to send. It is made on this device, and you choose who gets it."
        full="Make the full kundli" fullNote="The full kundli has the birth details, charts, every reason and all the periods. It is for a pandit or close family, because it gives away the exact birth date."
        renamed={renamed && 'The PDF can only print names in English or Hindi letters, so it says “This kundli” instead.'}
        make={async (full) => {
          const r = renamed ? readPerson({ ...person, name: 'This kundli' }, data) : reading;
          return { name: oneFileName(r.name), body: await (await import('../report/OneReport.tsx')).makePdf(r, full) };
        }} />
      <div className="band actions">{actions}</div>
    </>
  );
}

function Hero({ name, note, children }: { name: string; note?: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <section className="score band">
      <h1 className="couple" ref={heading} tabIndex={-1}>{name}</h1>
      {note && <p className="sample">{note}</p>}
      {children}
    </section>
  );
}

function Strongest({ title, themes }: { title: string; themes: { id: string; name: string; high: string }[] }) {
  return (
    <section className="band pale" aria-labelledby="strongest">
      <h2 id="strongest">{title}</h2>
      {themes.length === 0 && <p className="lead">No theme is much stronger than in other charts.</p>}
      <div className="columns three">{themes.map((t) => <div key={t.id}><h3>{t.name}</h3><p>{t.high}</p></div>)}</div>
    </section>
  );
}

/** Every main period from birth, each opening to its sub-periods. */
function Periods({ reading: { chart, now, person: { timeZone } } }: { reading: PersonReading }) {
  const birth = chart.utc.getTime();
  const current = (p: { start: number; end: number }) => (now >= p.start && now < p.end ? <em>Now</em> : null);
  return (
    <div className="all-periods">
      <h3>From birth</h3>
      {chart.dashas.map((d) => (
        <details key={d.start}>
          <summary><b>{PLANET_NAMES[d.planet]}</b> <span>{day(Math.max(d.start, birth), timeZone)} to {day(d.end, timeZone)}</span>{current(d)}</summary>
          <ul>{d.antardashas.filter((a) => a.end > birth).map((a) => <li key={a.start}><b>{PLANET_NAMES[a.planet]}</b> <span>{day(Math.max(a.start, birth), timeZone)} to {day(a.end, timeZone)}</span>{current(a)}</li>)}</ul>
        </details>
      ))}
    </div>
  );
}

/** What someone sees when they open one person's private link. */
export function HighlightsPage({ highlights: h, data }: { highlights: Highlights; data: RulesResponse }) {
  // The rules may have changed since the link was made, so a theme that has gone is left out.
  const themes = h.themes.flatMap((id) => data.themes.filter((t) => t.id === id));
  return (
    <>
      <Hero name={h.name} note="Shared with you">
        {h.moon !== null && <dl className="glance"><div><dt>Moon sign</dt><dd>{at(SIGNS, h.moon)}</dd></div></dl>}
      </Hero>
      <Strongest title="What stands out" themes={themes} />
      <div className="band actions"><a className="button gold" href="/kundli">See your own kundli</a></div>
    </>
  );
}
