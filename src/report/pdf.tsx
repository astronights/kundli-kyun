/** Fonts, styles and blocks the PDFs share. */
import { Font, Path, Rect, StyleSheet, Svg, Text, View } from '@react-pdf/renderer';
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
import type { Person } from '../content/sample.ts';
import { NAKSHATRAS, PLANETS, PLANET_NAMES, SIGNS, at, dignity, nakshatraOf, type Chart } from '../engine/index.ts';
import type { ThemeResult } from '../rules/evaluate.ts';
import { NORTH_LINES, NORTH_NUMBERS, NORTH_PLANETS, northPerRow, planetRows } from '../ui/KundliChart.tsx';
import { DIGNITIES, LEVELS, degrees, ruleStatus, signed } from './reading.ts';

const twoWeights = (family: string, normal: string, bold: string) => Font.register({ family, fonts: [{ src: normal }, { src: bold, fontWeight: 700 }] });
twoWeights('Mukta', mukta, muktaBold);
twoWeights('Mukta Ext', muktaExt, muktaExtBold);
twoWeights('Mukta Hindi', muktaHindi, muktaHindiBold);
Font.register({ family: 'Rozha', src: rozha });
Font.register({ family: 'Rozha Ext', src: rozhaExt });
Font.register({ family: 'Rozha Hindi', src: rozhaHindi });
Font.registerHyphenationCallback((word) => [word]);

const BODY = ['Mukta', 'Mukta Ext', 'Mukta Hindi'];
export const DISPLAY = ['Rozha', 'Rozha Ext', 'Rozha Hindi'];
export const [RANI, INK, DIM, PALE, LINE, GOLD, ORANGE] = ['#c30f5b', '#3a0720', '#7a4a60', '#fdeef4', '#efcfdc', '#ffb91d', '#f08a00'];
export const s = StyleSheet.create({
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

/** `first` stays on the same page as the title. */
export function Section({ title, first, children, pageBreak = false }: { title: string; first: ReactNode; children?: ReactNode; pageBreak?: boolean }) {
  return <View style={pageBreak ? {} : s.section} break={pageBreak}><View wrap={false}><Text style={s.h2}>{title}</Text>{first}</View>{children}</View>;
}
export function ThemeBlock({ t }: { t: ThemeResult }) {
  return (
    <View style={s.line} wrap={false}>
      <View style={s.between}><Text style={s.h3}>{t.theme.name}</Text><Text style={[s.bold, { color: RANI }]}>{LEVELS[t.level]}</Text></View>
      {t.level !== 'none' && <Meter value={t.percentile} />}
      <Text>{t.text}</Text>
      {t.hits.length === 0 && <Text style={s.dim}>None of the {t.rulesChecked} rules for this theme are true of this chart.</Text>}
      {t.hits.map((h) => (
        <View key={h.rule.id} style={[s.row, { fontSize: 9.5 }]}><Text style={[s.bold, { width: 22, color: RANI }]}>{signed(h.rule.points)}</Text><Text style={{ flex: 1 }}>{h.why}. <Text style={s.dim}>{ruleStatus(h.rule)}</Text></Text></View>
      ))}
    </View>
  );
}
export function Meter({ value, color = RANI }: { value: number; color?: string }) {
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
export const birthText = (p: Person) => `Born ${longDate(p.date)}, ${p.time === null ? 'time not known' : `at ${p.time}`}, ${p.place} (${p.latitude}, ${p.longitude}, ${p.timeZone} time)`;

/** At the foot of every page. */
export function Foot({ disclaimer }: { disclaimer: string }) {
  return (
    <View style={s.footer} fixed>
      <Text>{disclaimer}</Text>
      <View style={s.row}><Text style={{ color: RANI }}>Kundli Kyun</Text><Text style={{ marginLeft: 8 }} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} /></View>
    </View>
  );
}
/** Both charts, then every position. */
export function Charts({ chart }: { chart: Chart }) {
  return (
    <>
      <View style={[s.between, { marginTop: 8 }]}>
        {[false, true].map((navamsa) => <View key={String(navamsa)}><Text style={[s.bold, { textAlign: 'center' }]}>{navamsa ? 'Navamsa' : 'Birth chart'}</Text><Diagram chart={chart} navamsa={navamsa} /></View>)}
      </View>
      <Positions chart={chart} />
    </>
  );
}
