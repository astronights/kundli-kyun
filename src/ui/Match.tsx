import { useMemo, useState, type ReactNode } from 'react';
import { bhakootText, kootaValues, KOOTA_NAMES, mangalPair, mangalText, nadiText, verdict } from '../content/en.ts';
import { SAMPLE, type Person } from '../content/sample.ts';
import {
  NAKSHATRAS, PLANETS, PLANET_NAMES, SIGNS, ashtakoot, at, castChart, dashaAt, dignity, mangalDosha, nakshatraOf, type Ashtakoot, type Chart,
} from '../engine/index.ts';
import { compareThemes, type Comparison } from '../rules/couple.ts';
import { readThemes, type Level, type ThemeResult } from '../rules/evaluate.ts';
import { text } from '../rules/texts.ts';
import type { RulesResponse, Texts } from '../rules/types.ts';
import { Footer } from './Footer.tsx';
import { KundliChart, type ChartStyle } from './KundliChart.tsx';
import { Marigold, points } from './Marigold.tsx';
import { Knot, SectionBreak } from './ornaments.tsx';
import { useRules } from './useRules.ts';
import { RuleStatus, Why } from './Why.tsx';

type Pair<T> = [T, T];
const both = <T, U>([a, b]: Pair<T>, f: (x: T) => U): Pair<U> => [f(a), f(b)];

export function Match() {
  const rules = useRules();
  return (
    <>
      <header className="bar"><a href="/">Kundli Kyun</a></header>
      <main>
        {rules.status === 'loading' && <p className="band notice" role="status">Reading the charts…</p>}
        {rules.status === 'failed' && (
          <div className="band notice" role="alert">
            <p>The rules could not be loaded. Check your connection and try again.</p>
            <button type="button" className="button gold" onClick={rules.retry}>Try again</button>
          </div>
        )}
        {rules.status === 'ready' && <Results people={SAMPLE} data={rules.data} />}
      </main>
      <Footer />
    </>
  );
}

function Results({ people, data }: { people: Pair<Person>; data: RulesResponse }) {
  const { charts, match, themes, comparisons, now } = useMemo(() => {
    const charts = both(people, castChart);
    const themes = both(charts, (c) => readThemes(c, data, data.calibration));
    return {
      charts, themes, now: Date.now(),
      match: ashtakoot(charts[0].longitude.Mo, charts[1].longitude.Mo),
      comparisons: compareThemes(...themes, [people[0].name, people[1].name], data.texts),
    };
  }, [people, data]);
  const names = both(people, (p) => p.name);
  return (
    <>
      <Score names={names} match={match} texts={data.texts} />
      <Doshas names={names} charts={charts} match={match} />
      <Themes names={names} themes={themes} />
      <SectionBreak />
      <Differences names={names} comparisons={comparisons} />
      <Dashas names={names} charts={charts} now={now} texts={data.texts} />
      <Charts names={names} charts={charts} />
    </>
  );
}

function Score({ names, match, texts }: { names: Pair<string>; match: Ashtakoot; texts: Texts }) {
  return (
    <section className="score band">
      <h1 className="couple"><span>{names[0]}</span><Knot /><span className="visually-hidden"> and </span><span>{names[1]}</span></h1>
      <p className="sample">A sample couple</p>
      <div className="score-grid">
        <div>
          <Marigold kootas={match.kootas} total={match.total} />
          <p className="verdict">{verdict(match.total)}</p>
        </div>
        <ol className="kootas">
          {match.kootas.map((k) => {
            const [bride, groom] = kootaValues(k);
            return (
              <li key={k.id}>
                <div className="koota"><h2>{KOOTA_NAMES[k.id]}<small>{text(texts, `koota.${k.id}.title`)}</small></h2><b>{points(k.points)}<span> of {k.max}</span></b></div>
                <p>{text(texts, `koota.${k.id}.about`)}</p>
                <p className="values">{bride === groom ? `Both: ${bride}` : `${names[0]}: ${bride} · ${names[1]}: ${groom}`}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Doshas({ names, charts, match }: { names: Pair<string>; charts: Pair<Chart>; match: Ashtakoot }) {
  const mangal = both(charts, mangalDosha);
  const pair = (found: boolean, t: { fact: string; exceptions: string[] }) => ({ state: !found ? 'Clear' : t.exceptions.length ? 'Present, with an exception' : 'Present', ...t });
  const nadi = pair(match.nadiDosha !== null, nadiText(match));
  const bhakoot = pair(match.bhakootDosha !== null, bhakootText(match));
  return (
    <section className="band" aria-labelledby="doshas">
      <h2 id="doshas">Doshas</h2>
      <p className="lead">The three checks families ask about first, with every exception found.</p>
      <div className="columns three">
        <Dosha name="Mangal" state={mangalPair(mangal)}>
          {names.map((name, i) => {
            const t = mangalText(at(charts, i), at(mangal, i));
            return <p key={i}><strong>{name} is {t.level}.</strong> {t.fact} {t.exceptions.join(' ')}</p>;
          })}
        </Dosha>
        {([['Nadi', nadi, match.nadiDosha], ['Bhakoot', bhakoot, match.bhakootDosha]] as const).map(([name, d, found]) => (
          <Dosha key={name} name={name} state={d.state}><p>{d.fact} {found && (d.exceptions.length ? d.exceptions.join(' ') : 'No standard exception applies.')}</p></Dosha>
        ))}
      </div>
    </section>
  );
}
function Dosha({ name, state, children }: { name: string; state: string; children: ReactNode }) {
  return <div className="dosha"><h3>{name} dosha</h3><p className="state">{state}</p>{children}</div>;
}

const LEVELS: Record<Level, string> = { low: 'Light', mid: 'Moderate', high: 'Strong' };

function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{name}</button>)}
    </div>
  );
}

function Themes({ names, themes }: { names: Pair<string>; themes: Pair<ThemeResult[]> }) {
  const [who, setWho] = useState<'0' | '1'>('0');
  return (
    <section className="band pale" aria-labelledby="themes">
      <h2 id="themes">Each person</h2>
      <p className="lead">Bars show how strong a theme is next to 6,000 random birth charts.</p>
      <Segmented label="Person" options={[['0', names[0]], ['1', names[1]]]} value={who} onChange={setWho} />
      <div className="columns three themes">
        {themes[Number(who) as 0 | 1].map((t) => (
          <div key={t.theme.id}>
            <h3>{t.theme.name}<span>{LEVELS[t.level]}</span></h3>
            <div className="meter" role="img" aria-label={`Stronger than ${t.percentile}% of charts`}><i style={{ width: `${t.percentile}%` }} /></div>
            <p>{t.text}</p>
            <Why about={t.theme.name}>
              {t.hits.length === 0 && <p>None of the {t.rulesChecked} rules for this theme are true of this chart.</p>}
              <ul>{t.hits.map((h) => <li key={h.rule.id}><b>{h.rule.points > 0 ? `+${h.rule.points}` : `−${-h.rule.points}`}</b><span>{h.why}. <RuleStatus rule={h.rule} /></span></li>)}</ul>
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
const month = (t: number) => new Date(t).toLocaleDateString('en', { month: 'short', year: 'numeric' });

function Dashas({ names, charts, now, texts }: { names: Pair<string>; charts: Pair<Chart>; now: number; texts: Texts }) {
  const end = now + 25 * YEAR;
  return (
    <section className="band rani" aria-labelledby="periods">
      <h2 id="periods">The next 25 years</h2>
      <p className="lead">In Vimshottari dasha, each planet rules a stretch of life. Marigold marks the current one.</p>
      {names.map((name, i) => {
        const chart = at(charts, i);
        const running = dashaAt(chart.dashas, now);
        if (!running) return <div key={i} className="timeline"><h3>{name}</h3><p>Past the 120-year cycle.</p></div>;
        const next = chart.dashas[chart.dashas.indexOf(running.maha) + 1];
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
            <p>
              Now in {PLANET_NAMES[running.maha.planet]}, a period of {text(texts, `dasha.${running.maha.planet}`)}.{' '}
              {running.antar.planet !== running.maha.planet && <>Within it, {PLANET_NAMES[running.antar.planet]} runs until {month(running.antar.end)}, bringing in {text(texts, `dasha.${running.antar.planet}`)}. </>}
              {next && <>{PLANET_NAMES[next.planet]} starts in {month(next.start)}: {text(texts, `dasha.${next.planet}`)}.</>}
            </p>
          </div>
        );
      })}
    </section>
  );
}

const degrees = (longitude: number) => { const d = longitude % 30; return `${Math.floor(d)}° ${String(Math.floor((d % 1) * 60)).padStart(2, '0')}′`; };
const DIGNITIES = { exalted: 'exalted', debilitated: 'debilitated', 'own-sign': 'own sign' };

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
              <p>{c.ascendant === null ? 'Ascendant not known' : `${at(SIGNS, c.firstSign)} ascendant`}, Moon in {at(SIGNS, c.sign.Mo)}, born under {at(NAKSHATRAS, c.nakshatra)}, quarter {c.pada}.</p>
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
