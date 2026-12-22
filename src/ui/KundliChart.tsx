import { PLANETS, SIGNS, at, type Chart, type Planet } from '../engine/index.ts';

export type ChartStyle = 'north' | 'south';

export function planetRows(planets: Planet[], perRow: number): string[] {
  const rows: string[] = [];
  for (let i = 0; i < planets.length; i += perRow) rows.push(planets.slice(i, i + perRow).join(' '));
  return rows;
}
/** Planets in rows, centred on a point. */
function Planets({ x, y, planets, perRow }: { x: number; y: number; planets: Planet[]; perRow: number }) {
  const rows = planetRows(planets, perRow);
  return rows.map((row, i) => <text key={row} x={x} y={y + (i - (rows.length - 1) / 2) * 16 + 5}>{row}</text>);
}

export const NORTH_LINES = 'M2 2L298 298M298 2L2 298M150 2L298 150L150 298L2 150Z';
export const NORTH_PLANETS = [[150, 72], [75, 27], [27, 75], [75, 147], [27, 225], [75, 273], [150, 222], [225, 273], [273, 225], [225, 147], [273, 75], [225, 27]] as const;
export const NORTH_NUMBERS = [[150, 122], [75, 62], [60, 79], [122, 154], [60, 229], [75, 247], [150, 187], [225, 247], [240, 229], [178, 154], [240, 79], [225, 62]] as const;
/** The side houses are narrow. */
export const northPerRow = (house: number): number => ([2, 4, 8, 10].includes(house) ? 2 : 4);
const SOUTH_CELLS = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]] as const;

export function KundliChart({ chart, name, style, navamsa }: { chart: Chart; name: string; style: ChartStyle; navamsa: boolean }) {
  const signs = navamsa ? chart.navamsaSign : chart.sign;
  const first = navamsa ? chart.navamsaFirstSign : chart.firstSign;
  const inSign = (s: number) => PLANETS.filter((p) => signs[p] === s);
  return (
    <svg className="kundli" viewBox="0 0 300 300" role="img" aria-label={`${navamsa ? 'Navamsa' : 'Birth'} chart of ${name}. The positions are listed below it.`}>
      {style === 'north' ? (
        <>
          <rect x="2" y="2" width="296" height="296" />
          <path d={NORTH_LINES} />
          {NORTH_PLANETS.map(([x, y], i) => {
            const s = (first + i) % 12;
            const [nx, ny] = at(NORTH_NUMBERS, i);
            return <g key={i}><text className="sign" x={nx} y={ny}>{s + 1}</text><Planets x={x} y={y} planets={inSign(s)} perRow={northPerRow(i)} /></g>;
          })}
        </>
      ) : (
        SOUTH_CELLS.map(([x, y], s) => (
          <g key={s}>
            <rect x={2 + x * 74} y={2 + y * 74} width="74" height="74" />
            <text className="sign" x={39 + x * 74} y={16 + y * 74}>{at(SIGNS, s).slice(0, 3)}{s === first ? (chart.housesFrom === 'moon' ? ' · Moon' : ' · Asc') : ''}</text>
            <Planets x={39 + x * 74} y={44 + y * 74} planets={inSign(s)} perRow={3} />
          </g>
        ))
      )}
    </svg>
  );
}
