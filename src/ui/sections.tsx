/** The parts that the couple and one-person pages share. */
import { useState, type ReactNode } from 'react';
import { NAKSHATRAS, PLANETS, PLANET_NAMES, SIGNS, at, dashaAt, dignity, nakshatraOf, type Chart } from '../engine/index.ts';
import { DIGNITIES, LEVELS, chartText, dashaText, degrees, moonHousesText, signed } from '../report/reading.ts';
import type { ThemeResult } from '../rules/evaluate.ts';
import type { RulesResponse, Texts } from '../rules/types.ts';
import { Footer } from './Footer.tsx';
import { KundliChart, type ChartStyle } from './KundliChart.tsx';
import { useRules } from './useRules.ts';
import { RuleStatus, Why } from './Why.tsx';

export function Page({ children }: { children: ReactNode }) {
  return <><header className="bar"><a href="/">Kundli Kyun</a></header><main>{children}</main><Footer /></>;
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

function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, name]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{name}</button>)}
    </div>
  );
}

export function Themes({ title, names, themes, charts }: { title: string; names: readonly string[]; themes: readonly ThemeResult[][]; charts: readonly Chart[] }) {
  const [who, setWho] = useState('0');
  const index = Number(who);
  return (
    <section className="band pale" aria-labelledby="themes">
      <h2 id="themes">{title}</h2>
      <p className="lead">Bars compare each chart with 6,000 random ones. A tradition’s view of a chart is not a fact about a person.</p>
      {names.length > 1 && <Segmented label="Person" options={names.map((n, i) => [String(i), n] as const)} value={who} onChange={setWho} />}
      {at(charts, index).housesFrom === 'moon' && <p className="aside">{moonHousesText(at(names, index))}</p>}
      <div className="columns three themes">
        {at(themes, index).map((t) => (
          <div key={t.theme.id}>
            <h3>{t.theme.name}<span>{LEVELS[t.level]}</span></h3>
            {t.level !== 'none' && <div className="meter" role="img" aria-label={`Stronger than ${t.percentile}% of charts`}><i style={{ width: `${t.percentile}%` }} /></div>}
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

const YEAR = 365.25 * 864e5;
const year = (t: number) => new Date(t).getFullYear();

export function Dashas({ names, charts, now, texts, children }: { names: readonly string[]; charts: readonly Chart[]; children?: ReactNode; now: number; texts: Texts }) {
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
            {names.length > 1 && <h3>{name}</h3>}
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
      {children}
    </section>
  );
}

export function Charts({ names, charts }: { names: readonly string[]; charts: readonly Chart[] }) {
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
              {names.length > 1 && <h3>{name}</h3>}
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
