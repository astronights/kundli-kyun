import type { CSSProperties } from 'react';
import type { KootaResult } from '../engine/index.ts';
import { points } from '../report/reading.ts';

/** A frilled wedge, narrow enough at every radius that neighbours never overlap. */
export const PETAL = (r: number) => `M88 -5.6L${r - 20} -13C${r - 6} -15 ${r + 1} -11 ${r - 3} -6Q${r + 5} -5 ${r} 0Q${r + 5} 5 ${r - 3} 6C${r + 1} 11 ${r - 6} 15 ${r - 20} 13L88 5.6Z`;
/** The ruffled heart. Decoration only, so it is the same whatever the score. */
export const RUFFLES = [{ n: 20, r: 100, size: 15 }, { n: 18, r: 87, size: 15 }, { n: 16, r: 73, size: 14 }];
const GAP = 3.2;

type Petals = readonly Pick<KootaResult, 'id' | 'max' | 'points'>[];
/** Where each of the 36 petals goes, and how much of its point was won. */
export function layPetals(kootas: Petals): { key: string; turn: string; share: number; long: boolean }[] {
  const step = (360 - kootas.length * GAP) / 36;
  let angle = -90;
  return kootas.flatMap((k) => {
    const group = Array.from({ length: k.max }, (_, i) => ({
      key: `${k.id}${i}`, turn: (angle + (i + 0.5) * step).toFixed(2), share: Math.max(0, Math.min(1, k.points - i)), long: i % 2 === 1,
    }));
    angle += k.max * step + GAP;
    return group;
  });
}

/** The score as a flower: one petal per point, grouped by koota, filled where the point was won. */
export function Marigold({ kootas, total }: { kootas: Petals; total: number }) {
  const petals = layPetals(kootas).map(({ key, turn, share, long }, i) => (
    <g key={key} transform={`rotate(${turn})`}>
      <path className="petal-empty" d={PETAL(long ? 186 : 176)} />
      {share > 0 && <path className="petal" style={{ '--i': i, '--share': share < 1 ? 0.55 : 1 } as CSSProperties} d={PETAL(long ? 186 : 176)} />}
    </g>
  ));
  return (
    <svg className="marigold" viewBox="-192 -192 384 384" role="img" aria-label={`${points(total)} out of 36, drawn as a marigold with a petal for each point`}>
      {petals}
      {RUFFLES.map(({ n, r, size }, ring) => (
        <g key={ring} className={ring % 2 ? 'ruffle' : 'ruffle-dark'}>
          <circle r={r} />
          {Array.from({ length: n }, (_, i) => <circle key={i} transform={`rotate(${((i + ring / 2) * 360) / n})`} cx={r - 3} r={size * 0.72} />)}
        </g>
      ))}
      <circle r="62" fill="#fff" />
      <text className="total" y="12">{points(total)}</text>
      <text className="outof" y="35">out of 36</text>
    </svg>
  );
}
