import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { kootaValues, KOOTA_NAMES, KOOTA_SOURCE, verdict } from '../content/en.ts';
import { SAMPLE, type Person } from '../content/sample.ts';
import { NAKSHATRAS, PLANETS, PLANET_NAMES, SIGNS, at, dashaAt, dignity, nakshatraOf, type Chart, type KootaResult } from '../engine/index.ts';
import { deleteCouple, loadCouple, saveCouple } from '../form/storage.ts';
import { deleteLink, loadLinks } from '../share/links.ts';
import {
  DIGNITIES, LEVELS, chartText, dashaText, degrees, moonHousesText, points, rangeText, readCouple, signed, type Dosha as DoshaResult, type Pair, type Unknown,
} from '../report/reading.ts';
import type { Comparison } from '../rules/couple.ts';
import type { ThemeResult } from '../rules/evaluate.ts';
import { text } from '../rules/texts.ts';
import type { RulesResponse, Texts } from '../rules/types.ts';
import { CoupleForm } from './CoupleForm.tsx';
import { Footer } from './Footer.tsx';
import { KundliChart, type ChartStyle } from './KundliChart.tsx';
import { Marigold } from './Marigold.tsx';
import { Knot, SectionBreak } from './ornaments.tsx';
import { SaveReport } from './SaveReport.tsx';
import { ShareLink } from './ShareLink.tsx';
import { useRules } from './useRules.ts';
import { RuleStatus, Why } from './Why.tsx';

export function Page({ children }: { children: ReactNode }) {
  return <><header className="bar"><a href="/">Kundli Kyun</a></header><main>{children}</main><Footer /></>;
}

export function Sample() {
  return <Page><Loaded people={SAMPLE} actions={<a className="button gold" href="/match">Match two kundlis</a>} note="A sample couple" /></Page>;
}

/** The form, then the results. Moving between them adds a history entry but never changes the address. */
export function Match() {
  const [saved, setSaved] = useState(loadCouple);
  const [editing, setEditing] = useState(saved === null);
  useEffect(() => {
    window.history.replaceState({ editing }, '');
    const back = (e: PopStateEvent) => setEditing((e.state as { editing?: boolean } | null)?.editing ?? true);
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
    // Only the first view needs recording; go() records the rest.
  }, []);
  const go = (next: boolean) => { window.history.pushState({ editing: next }, ''); setEditing(next); window.scrollTo(0, 0); };
  /** Links go too. One that cannot be deleted now stays listed, and expires by itself. */
  const remove = () => { deleteCouple(); void Promise.allSettled(loadLinks().map(deleteLink)); setSaved(null); setEditing(true); window.scrollTo(0, 0); };
  if (saved === null || editing) {
    return (
      <Page>
        <CoupleForm initial={saved?.form ?? null} onDelete={saved ? remove : null}
          onDone={(couple) => { saveCouple(couple.form); setSaved(couple); go(false); }} />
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

export function Loading({ children }: { children: (data: RulesResponse) => ReactNode }) {
  const rules = useRules();
  if (rules.status === 'loading') return <p className="band notice" role="status">Reading the charts…</p>;
  if (rules.status === 'failed') {
    return (
      <div className="band notice" role="alert">
        <p>The rules could not be loaded. Check your connection and try again.</p>
        <button type="button" className="button gold" onClick={rules.retry}>Try again</button>
      </div>
    );
  }
  return children(rules.data);
}

function Results({ people, data, actions, note }: View & { data: RulesResponse }) {
  const reading = useMemo(() => readCouple(people, data), [people, data]);
  const { names, charts, match, themes, comparisons, now, unknown } = reading;
  return (
    <>
      <Score names={names} kootas={match.kootas.map((k) => ({ ...k, values: kootaValues(k) }))} total={match.total} texts={data.texts} note={note} unknown={unknown} />
      <Doshas doshas={reading.doshas} />
      <Themes names={names} themes={themes} charts={charts} />
      <SectionBreak />
      <Differences names={names} comparisons={comparisons} />
      <Dashas names={names} charts={charts} now={now} texts={data.texts} />
      <Charts names={names} charts={charts} />
      {!note && <ShareLink reading={reading} />}
      <SaveReport people={people} data={data} />
      <div className="band actions">{actions}</div>
    </>
  );
}

interface KootaRow { id: KootaResult['id']; max: number; points: number; values?: [string, string] }
export function Score({ names, kootas, total, texts, note, unknown }: { names: Pair<string>; kootas: KootaRow[]; total: number; texts: Texts; note?: string; unknown: Unknown | null }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <section className="score band">
      <h1 className="couple" ref={heading} tabIndex={-1}><span>{names[0]}</span><Knot /><span className="visually-hidden"> and </span><span>{names[1]}</span></h1>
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

function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{name}</button>)}
    </div>
  );
}

function Themes({ names, themes, charts }: { names: Pair<string>; themes: Pair<ThemeResult[]>; charts: Pair<Chart> }) {
  const [who, setWho] = useState<'0' | '1'>('0');
  const index = Number(who) as 0 | 1;
  return (
    <section className="band pale" aria-labelledby="themes">
      <h2 id="themes">Each person</h2>
      <p className="lead">Bars show how strong a theme is next to 6,000 random birth charts.</p>
      <Segmented label="Person" options={[['0', names[0]], ['1', names[1]]]} value={who} onChange={setWho} />
      {charts[index].housesFrom === 'moon' && <p className="aside">{moonHousesText(names[index])}</p>}
      <div className="columns three themes">
        {themes[index].map((t) => (
          <div key={t.theme.id}>
            <h3>{t.theme.name}<span>{LEVELS[t.level]}</span></h3>
            <div className="meter" role="img" aria-label={`Stronger than ${t.percentile}% of charts`}><i style={{ width: `${t.percentile}%` }} /></div>
            <p>{t.text}</p>
            <Why about={t.theme.name}>
              {t.hits.length === 0 && <p>None of the {t.rulesChecked} rules for this theme are true of this chart.</p>}
              <ul>{t.hits.map((h) => <li key={h.rule.id}><b>{signed(h.rule.points)}</b><span>{h.why}. <RuleStatus rule={h.rule} /></span></li>)}</ul>
            </Why>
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
            {names.map((name, i) => (
              <div key={i} className={`duo person-${i}`}><span>{name}</span><div className="meter" role="img" aria-label={`Stronger than ${at(c.percentiles, i)}% of charts`}><i style={{ width: `${at(c.percentiles, i)}%` }} /></div></div>
            ))}
          </div>
          <div><p>{c.text}</p><p className="ask">{c.ask}</p></div>
        </div>
      ))}
    </section>
  );
}

const YEAR = 365.25 * 864e5;
const year = (t: number) => new Date(t).getFullYear();

function Dashas({ names, charts, now, texts }: { names: Pair<string>; charts: Pair<Chart>; now: number; texts: Texts }) {
  const end = now + 25 * YEAR;
  return (
    <section className="band rani" aria-labelledby="periods">
      <h2 id="periods">The next 25 years</h2>
      <p className="lead">In Vimshottari dasha, each planet rules a stretch of life. Marigold marks the current one.</p>
      {names.map((name, i) => {
        const chart = at(charts, i);
        const running = dashaAt(chart.dashas, now);
        if (!running) return <div key={i} className="timeline"><h3>{name}</h3><p>{dashaText(chart, now, texts)}</p></div>;
        return (
          <div key={i} className="timeline">
            <h3>{name}</h3>
            <div className="periods" aria-hidden="true">
              {chart.dashas.filter((d) => d.end > now && d.start < end).map((d) => (
                <div key={d.start} className={d === running.maha ? 'now' : ''} style={{ flexGrow: Math.min(d.end, end) - Math.max(d.start, now) }}>
                  <b>{PLANET_NAMES[d.planet]}</b><small>{d.end > end ? `from ${year(d.start)}` : `to ${year(d.end)}`}</small>
                </div>
              ))}
            </div>
            <p>{dashaText(chart, now, texts)}</p>
          </div>
        );
      })}
    </section>
  );
}

function Charts({ names, charts }: { names: Pair<string>; charts: Pair<Chart> }) {
  const [style, setStyle] = useState<ChartStyle>('north');
  const [division, setDivision] = useState<'birth' | 'navamsa'>('birth');
  return (
    <section className="band" aria-labelledby="charts">
      <h2 id="charts">Birth charts</h2>
      <p className="lead">Compare these with a pandit’s chart to check that the birth details were read the same way.</p>
      <div className="controls">
        <Segmented label="Chart style" options={[['north', 'North Indian'], ['south', 'South Indian']]} value={style} onChange={setStyle} />
        <Segmented label="Chart" options={[['birth', 'Birth chart'], ['navamsa', 'Navamsa']]} value={division} onChange={setDivision} />
      </div>
      <div className="columns two">
        {names.map((name, i) => {
          const c = at(charts, i);
          return (
            <div key={i}>
              <h3>{name}</h3>
              <p>{chartText(c)}</p>
              <KundliChart chart={c} name={name} style={style} navamsa={division === 'navamsa'} />
              <details className="why"><summary>Planet positions<span className="visually-hidden"> for {name}</span></summary>
                <table>
                  <thead><tr><th>Planet</th><th>Position</th><th>Star</th><th>House</th></tr></thead>
                  <tbody>
                    {c.ascendant !== null && <tr><td>Ascendant</td><td>{at(SIGNS, c.firstSign)} {degrees(c.ascendant)}</td><td>{at(NAKSHATRAS, nakshatraOf(c.ascendant))}</td><td>1</td></tr>}
                    {PLANETS.map((p) => { const d = dignity(p, c.sign[p]); return <tr key={p}><td>{PLANET_NAMES[p]}</td><td>{at(SIGNS, c.sign[p])} {degrees(c.longitude[p])}{d && <small>{DIGNITIES[d]}</small>}</td><td>{at(NAKSHATRAS, nakshatraOf(c.longitude[p]))}</td><td>{c.house[p]}</td></tr>; })}
                  </tbody>
                </table>
              </details>
            </div>
          );
        })}
      </div>
    </section>
  );
}
