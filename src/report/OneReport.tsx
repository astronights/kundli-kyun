import { Document, Page, Text, View, pdf } from '@react-pdf/renderer';
import { PLANET_NAMES, SIGNS, at } from '../engine/index.ts';
import { Charts, DIM, DISPLAY, Foot, LINE, PALE, RANI, Section, ThemeBlock, birthText, s } from './pdf.tsx';
import { chartText, dashaText, day, moonHousesText, type PersonReading } from './reading.ts';

function OneReport({ reading, full }: { reading: PersonReading; full: boolean }) {
  const { name, chart, themes, strongest, mangal, now, texts } = reading;
  const [first, ...others] = themes;
  const birth = chart.utc.getTime();
  return (
    <Document title={`${name}: ${full ? 'kundli' : 'kundli highlights'}`} creator="Kundli Kyun" producer="Kundli Kyun" language="en">
      <Page size="A4" style={s.page}>
        <Foot disclaimer="Astrology is a tradition. There is no scientific evidence that it describes a person or their future." />
        <Text style={s.title}>{name}</Text>
        {!full && reading.moonCertain && (
          <View style={{ backgroundColor: PALE, borderRadius: 6, padding: 12, marginTop: 10, alignItems: 'center' }}>
            <Text style={{ color: DIM }}>Moon sign</Text>
            <Text style={{ fontFamily: DISPLAY, fontSize: 22, lineHeight: 1.35, color: RANI }}>{at(SIGNS, chart.sign.Mo)}</Text>
          </View>
        )}
        {full && (
          <View style={{ marginTop: 6 }}>
            <Text>{birthText(reading.person)}</Text>
            <Text>{chartText(chart)}</Text>
            {reading.unknown && <Text style={s.dim}>The birth time is not known. {reading.unknown} Positions are for noon.</Text>}
            <Charts chart={chart} />
          </View>
        )}
        <Section title="What stands out" first={strongest.length === 0 && <Text>No theme is much stronger than in other charts.</Text>}>
          {strongest.map((t) => <View key={t.theme.id} style={s.line} wrap={false}><Text style={s.h3}>{t.theme.name}</Text><Text>{t.text}</Text></View>)}
        </Section>
        {full && (
          <>
            {mangal && (
              <Section title="Mangal dosha" first={<>
                <Text style={[s.bold, { color: RANI }]}>{mangal.state}</Text>
                {mangal.lines.map((l) => <Text key={l.lead}><Text style={s.bold}>{l.lead}</Text> {l.text}</Text>)}
                <Text style={s.dim}>Source: {mangal.source.text}</Text>
              </>} />
            )}
            <Section title="Periods of life (Vimshottari dasha)" first={<Text style={{ marginBottom: 6 }}>{dashaText(chart, now, texts)}</Text>}>
              {chart.dashas.map((d) => (
                <View key={d.start} style={[s.row, { borderTopWidth: 0.5, borderTopColor: LINE, paddingVertical: 1.5 }]} wrap={false}>
                  <Text style={[s.bold, { width: '25%' }]}>{PLANET_NAMES[d.planet]}</Text><Text>{day(Math.max(d.start, birth), reading.person.timeZone)} to {day(d.end, reading.person.timeZone)}{now >= d.start && now < d.end ? '  (now)' : ''}</Text>
                </View>
              ))}
            </Section>
            <Section title="All the themes, and why" first={<>
              {chart.housesFrom === 'moon' && <Text style={[s.dim, { marginBottom: 4 }]}>{moonHousesText(name)}</Text>}
              {first && <ThemeBlock t={first} />}
            </>}>
              {others.map((t) => <ThemeBlock key={t.theme.id} t={t} />)}
            </Section>
          </>
        )}
      </Page>
    </Document>
  );
}

/** Drawn in the browser. Nothing is uploaded. */
export const makePdf = (reading: PersonReading, full: boolean): Promise<Blob> => pdf(<OneReport reading={reading} full={full} />).toBlob();
