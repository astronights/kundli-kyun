import { Circle, Document, Font, G, Page, Path, Rect, StyleSheet, Svg, Text, View, pdf } from '@react-pdf/renderer';
import mukta from '@fontsource/mukta/files/mukta-latin-400-normal.woff?url';
import muktaBold from '@fontsource/mukta/files/mukta-latin-700-normal.woff?url';
import muktaExt from '@fontsource/mukta/files/mukta-latin-ext-400-normal.woff?url';
import muktaExtBold from '@fontsource/mukta/files/mukta-latin-ext-700-normal.woff?url';
import muktaHindi from '@fontsource/mukta/files/mukta-devanagari-400-normal.woff?url';
import muktaHindiBold from '@fontsource/mukta/files/mukta-devanagari-700-normal.woff?url';
import rozha from '@fontsource/rozha-one/files/rozha-one-latin-400-normal.woff?url';
import rozhaExt from '@fontsource/rozha-one/files/rozha-one-latin-ext-400-normal.woff?url';
import rozhaHindi from '@fontsource/rozha-one/files/rozha-one-devanagari-400-normal.woff?url';
import type { ReactNode } from 'react';
import { KOOTA_NAMES, KOOTA_SOURCE, kootaValues, verdict } from '../content/en.ts';
import type { Person } from '../content/sample.ts';
import { NAKSHATRAS, PLANETS, PLANET_NAMES, SIGNS, at, dignity, nakshatraOf, type Chart } from '../engine/index.ts';
import type { ThemeResult } from '../rules/evaluate.ts';
import { text } from '../rules/texts.ts';
import { NORTH_LINES, NORTH_NUMBERS, NORTH_PLANETS, northPerRow, planetRows } from '../ui/KundliChart.tsx';
import { PETAL, RUFFLES, layPetals } from '../ui/Marigold.tsx';
import { DIGNITIES, LEVELS, chartText, dashaText, degrees, moonHousesText, points, rangeText, ruleStatus, signed, type Reading } from './reading.ts';

const twoWeights = (family: string, normal: string, bold: string) => Font.register({ family, fonts: [{ src: normal }, { src: bold, fontWeight: 700 }] });
twoWeights('Mukta', mukta, muktaBold);
twoWeights('Mukta Ext', muktaExt, muktaExtBold);
twoWeights('Mukta Hindi', muktaHindi, muktaHindiBold);
Font.register({ family: 'Rozha', src: rozha });
Font.register({ family: 'Rozha Ext', src: rozhaExt });
Font.register({ family: 'Rozha Hindi', src: rozhaHindi });
Font.registerHyphenationCallback((word) => [word]);

const BODY = ['Mukta', 'Mukta Ext', 'Mukta Hindi'];
const DISPLAY = ['Rozha', 'Rozha Ext', 'Rozha Hindi'];
const [RANI, INK, DIM, PALE, LINE, GOLD, ORANGE] = ['#c30f5b', '#3a0720', '#7a4a60', '#fdeef4', '#efcfdc', '#ffb91d', '#f08a00'];
const s = StyleSheet.create({
  page: { paddingTop: 34, paddingBottom: 48, paddingHorizontal: 44, fontFamily: BODY, fontSize: 10.5, lineHeight: 1.4, color: INK },
  title: { fontFamily: DISPLAY, fontSize: 30, lineHeight: 1.35, color: RANI, textAlign: 'center' },
  h2: { fontFamily: DISPLAY, fontSize: 19, lineHeight: 1.35, color: RANI, marginBottom: 6 },
  h3: { fontWeight: 700, fontSize: 12.5 },
  section: { marginTop: 22 },
  dim: { color: DIM },
  bold: { fontWeight: 700 },
  row: { flexDirection: 'row' },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  line: { borderTopWidth: 0.75, borderTopColor: LINE, paddingVertical: 4.5 },
  footer: { position: 'absolute', top: 806 /* The library drops fixed parts placed with `bottom`. */, left: 44, right: 44, fontSize: 8.5, color: DIM, flexDirection: 'row', justifyContent: 'space-between' },
});

function Flower({ reading: { match } }: { reading: Reading }) {
  return (
    <View style={{ width: 176, height: 176, alignSelf: 'center', marginTop: 2, marginBottom: 6 }}>
      <Svg viewBox="-192 -192 384 384" style={{ width: 176, height: 176 }}>
        {layPetals(match.kootas).map((p) => <Path key={p.key} transform={`rotate(${p.turn})`} d={PETAL(p.long ? 186 : 176)} fill={p.share === 0 ? '#f7dbe6' : p.share < 1 ? '#ffdc8e' : GOLD} />)}
        {RUFFLES.map(({ n, r, size }, ring) => (
          <G key={ring} fill={ring % 2 ? GOLD : ORANGE}>
            <Circle cx="0" cy="0" r={r} />
            {Array.from({ length: n }, (_, i) => { const a = ((i + ring / 2) * 2 * Math.PI) / n; return <Circle key={i} cx={(r - 3) * Math.cos(a)} cy={(r - 3) * Math.sin(a)} r={size * 0.72} />; })}
          </G>
        ))}
        <Circle cx="0" cy="0" r="62" fill="#fff" />
      </Svg>
      <View style={{ position: 'absolute', top: 63, left: 0, right: 0, alignItems: 'center' }}>
        <Text style={{ fontFamily: DISPLAY, fontSize: 24, lineHeight: 1.2 }}>{points(match.total)}</Text>
        <Text style={{ fontSize: 8.5, lineHeight: 1.2, color: DIM }}>out of 36</Text>
      </View>
    </View>
  );
}

/** `first` stays on the same page as the title. */
function Section({ title, first, children, pageBreak = false }: { title: string; first: ReactNode; children?: ReactNode; pageBreak?: boolean }) {
  return <View style={pageBreak ? {} : s.section} break={pageBreak}><View wrap={false}><Text style={s.h2}>{title}</Text>{first}</View>{children}</View>;
}
function ThemeBlock({ t }: { t: ThemeResult }) {
  return (
    <View style={s.line} wrap={false}>
      <View style={s.between}><Text style={s.h3}>{t.theme.name}</Text><Text style={[s.bold, { color: RANI }]}>{LEVELS[t.level]}</Text></View>
      <Meter value={t.percentile} />
      <Text>{t.text}</Text>
      {t.hits.length === 0 && <Text style={s.dim}>None of the {t.rulesChecked} rules for this theme are true of this chart.</Text>}
      {t.hits.map((h) => (
        <View key={h.rule.id} style={[s.row, { fontSize: 9.5 }]}><Text style={[s.bold, { width: 22, color: RANI }]}>{signed(h.rule.points)}</Text><Text style={{ flex: 1 }}>{h.why}. <Text style={s.dim}>{ruleStatus(h.rule)}</Text></Text></View>
      ))}
    </View>
  );
}
function Meter({ value, color = RANI }: { value: number; color?: string }) {
  return <View style={{ height: 5, borderRadius: 2.5, backgroundColor: LINE, marginVertical: 3 }}><View style={{ height: 5, borderRadius: 2.5, width: `${value}%`, backgroundColor: color }} /></View>;
}

function Diagram({ chart, navamsa }: { chart: Chart; navamsa: boolean }) {
  const signs = navamsa ? chart.navamsaSign : chart.sign;
  const first = navamsa ? chart.navamsaFirstSign : chart.firstSign;
  const label = (key: string, x: number, y: number, size: number, color: string, words: string) =>
    <Text key={key} x={x} y={y} textAnchor="middle" fill={color} style={{ fontFamily: 'Mukta', fontSize: size }}>{words}</Text>;
  return (
    <Svg viewBox="0 0 300 300" style={{ width: 200, height: 200 }}>
      <Rect x="2" y="2" width="296" height="296" fill="#fff" stroke={RANI} strokeWidth="2" />
      <Path d={NORTH_LINES} fill="none" stroke={RANI} strokeWidth="1.5" />
      {NORTH_PLANETS.flatMap(([x, y], i) => {
        const sign = (first + i) % 12;
        const [nx, ny] = at(NORTH_NUMBERS, i);
        const rows = planetRows(PLANETS.filter((p) => signs[p] === sign), northPerRow(i));
        return [label(`n${i}`, nx, ny, 12, DIM, String(sign + 1)), ...rows.map((row, r) => label(`${i}.${r}`, x, y + (r - (rows.length - 1) / 2) * 16 + 5, 15, INK, row))];
      })}
    </Svg>
  );
}

const COLUMNS = ['22%', '34%', '30%', '14%'];
function Positions({ chart: c }: { chart: Chart }) {
  const row = (key: string, cells: string[], bold = false) => (
    <View key={key} style={[s.row, { borderTopWidth: bold ? 0 : 0.5, borderTopColor: LINE, paddingVertical: 1.5 }, bold ? s.bold : {}]}>
      {cells.map((cell, i) => <Text key={i} style={{ width: at(COLUMNS, i) }}>{cell}</Text>)}
    </View>
  );
  return (
    <View style={{ marginTop: 10, fontSize: 9.5 }}>
      {row('head', ['Planet', 'Position', 'Star', 'House'], true)}
      {c.ascendant !== null && row('asc', ['Ascendant', `${at(SIGNS, c.firstSign)} ${degrees(c.ascendant)}`, at(NAKSHATRAS, nakshatraOf(c.ascendant)), '1'])}
      {PLANETS.map((p) => {
        const d = dignity(p, c.sign[p]);
        return row(p, [PLANET_NAMES[p], `${at(SIGNS, c.sign[p])} ${degrees(c.longitude[p])}${d ? ` (${DIGNITIES[d]})` : ''}`, at(NAKSHATRAS, nakshatraOf(c.longitude[p])), String(c.house[p])]);
      })}
    </View>
  );
}

const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const birthText = (p: Person) => `Born ${longDate(p.date)}, ${p.time === null ? 'time not known' : `at ${p.time}`}, ${p.place} (${p.latitude}, ${p.longitude}, ${p.timeZone} time)`;

function CoupleReport({ reading, details }: { reading: Reading; details: boolean }) {
  const { names, match, texts, unknown, charts, now } = reading;
  return (
    <Document title={`${names[0]} and ${names[1]}: kundli match`} creator="Kundli Kyun" producer="Kundli Kyun" language="en">
      <Page size="A4" style={s.page}>
        <View style={s.footer} fixed>
          <Text>Astrology is a tradition. There is no scientific evidence that it predicts how a marriage will go.</Text>
          <View style={s.row}><Text style={{ color: RANI }}>Kundli Kyun</Text><Text style={{ marginLeft: 8 }} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} /></View>
        </View>
        <Text style={s.title}>{names[0]} and {names[1]}</Text>
        <Flower reading={reading} />
        <Text style={[s.h3, { textAlign: 'center' }]}>{verdict(match.total)}</Text>
        {unknown && (
          <View style={{ backgroundColor: PALE, borderRadius: 6, padding: 10, marginTop: 10 }}>
            {unknown.notes.map((n, i) => <Text key={i}><Text style={s.bold}>{n.name}’s birth time is not known.</Text> {n.text}</Text>)}
            <Text>{rangeText(unknown)}</Text>
          </View>
        )}
        <View style={{ marginTop: 10 }}>
          {match.kootas.map((k) => {
            const [bride, groom] = kootaValues(k);
            return (
              <View key={k.id} style={s.line} wrap={false}>
                <View style={s.between}><Text style={s.h3}>{KOOTA_NAMES[k.id]}<Text style={{ fontWeight: 400, color: DIM }}>  {text(texts, `koota.${k.id}.title`)}</Text></Text><Text style={s.h3}>{points(k.points)} of {k.max}</Text></View>
                <Text style={s.dim}>{text(texts, `koota.${k.id}.about`)}</Text>
                <Text>{bride === groom ? `Both: ${bride}` : `${names[0]}: ${bride} · ${names[1]}: ${groom}`}</Text>
              </View>
            );
          })}
        </View>
        <Text style={[s.dim, { marginTop: 6 }]}>{KOOTA_SOURCE.before}{KOOTA_SOURCE.name}{KOOTA_SOURCE.after}</Text>

        <Section title="Doshas" pageBreak first={reading.doshas.map((d) => (
            <View key={d.name} style={s.line} wrap={false}>
              <View style={s.between}><Text style={s.h3}>{d.name} dosha</Text><Text style={[s.bold, { color: RANI }]}>{d.state}</Text></View>
              {d.lines.map((l, i) => <Text key={i}>{l.lead && <Text style={s.bold}>{l.lead} </Text>}{l.text}</Text>)}
              <Text style={s.dim}>Source: {d.source.text}</Text>
            </View>
          ))} />

        <Section title="Where you differ" first={<Text style={[s.dim, { marginBottom: 4 }]}>Biggest gap first. Bars show how strong a theme is next to 6,000 random birth charts.</Text>}>
          {reading.comparisons.map((c) => (
            <View key={c.theme.id} style={[s.line, s.row, { gap: 18 }]} wrap={false}>
              <View style={{ width: '27%' }}>
                <Text style={s.h3}>{c.theme.name}</Text>
                {names.map((name, i) => (
                  <View key={i} style={[s.row, { alignItems: 'center', gap: 6 }]}>
                    <Text style={{ fontSize: 9, width: 52, maxLines: 1, textOverflow: 'ellipsis' }}>{name}</Text>
                    <View style={{ flex: 1 }}><Meter value={at(c.percentiles, i)} color={i ? ORANGE : RANI} /></View>
                  </View>
                ))}
              </View>
              <View style={{ flex: 1 }}><Text>{c.text}</Text><Text style={{ color: RANI, marginTop: 3 }}>{c.ask}</Text></View>
            </View>
          ))}
        </Section>

        {names.map((name, i) => {
          const chart = at(charts, i);
          const [firstTheme, ...otherThemes] = at(reading.themes, i);
          const periods = <View style={{ marginTop: details ? 14 : 0 }} wrap={false}><Text style={s.h3}>Periods of life (Vimshottari dasha)</Text><Text>{dashaText(chart, now, texts)}</Text></View>;
          return (
            <Section key={i} title={name} pageBreak={details} first={!details ? periods : (
              <>
                <Text>{birthText(at(reading.people, i))}</Text>
                <Text>{chartText(chart)}</Text>
                <View style={[s.between, { marginTop: 8 }]}>
                  {[false, true].map((navamsa) => <View key={String(navamsa)}><Text style={[s.bold, { textAlign: 'center' }]}>{navamsa ? 'Navamsa' : 'Birth chart'}</Text><Diagram chart={chart} navamsa={navamsa} /></View>)}
                </View>
                <Positions chart={chart} />
              </>
            )}>
              {details && periods}
              <View wrap={false}>
                <Text style={[s.h3, { marginTop: 14, marginBottom: 4 }]}>Themes, and why</Text>
                {chart.housesFrom === 'moon' && <Text style={[s.dim, { marginBottom: 4 }]}>{moonHousesText(name)}</Text>}
                {firstTheme && <ThemeBlock t={firstTheme} />}
              </View>
              {otherThemes.map((t) => <ThemeBlock key={t.theme.id} t={t} />)}
            </Section>
          );
        })}
      </Page>
    </Document>
  );
}

/** Drawn in the browser. Nothing is uploaded. */
export const makePdf = (reading: Reading, details: boolean): Promise<Blob> => pdf(<CoupleReport reading={reading} details={details} />).toBlob();
