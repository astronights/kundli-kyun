import { Circle, Document, G, Page, Path, Svg, Text, View, pdf } from '@react-pdf/renderer';
import { KOOTA_NAMES, KOOTA_SOURCE, kootaValues, vashyaNote, verdict } from '../content/en.ts';
import { at } from '../engine/index.ts';
import { text } from '../rules/texts.ts';
import { PETAL, RUFFLES, layPetals } from '../ui/Marigold.tsx';
import { Charts, DIM, DISPLAY, Foot, GOLD, Meter, ORANGE, PALE, RANI, Section, ThemeBlock, birthText, s } from './pdf.tsx';
import { chartText, dashaText, moonHousesText, points, rangeText, rolesText, type Reading } from './reading.ts';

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

function CoupleReport({ reading, details }: { reading: Reading; details: boolean }) {
  const { names, match, texts, unknown, charts, now } = reading;
  const vashya = kootaValues(match.kootas.find((k) => k.id === 'vashya')!);
  const disputed = vashyaNote(match.kootas, vashya, match.total);
  return (
    <Document title={`${names[0]} and ${names[1]}: kundli match`} creator="Kundli Kyun" producer="Kundli Kyun" language="en">
      <Page size="A4" style={s.page}>
        <Foot disclaimer="Astrology is a tradition. There is no scientific evidence that it predicts how a marriage will go." />
        <Text style={s.title}>{names[0]} and {names[1]}</Text>
        {rolesText(names) && <Text style={[s.dim, { textAlign: 'center' }]}>{rolesText(names)}</Text>}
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
                {k.id === 'vashya' && disputed && <Text style={s.dim}>{disputed}</Text>}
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
                {c.kind !== 'unclear' && names.map((name, i) => (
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
                <Charts chart={chart} />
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
