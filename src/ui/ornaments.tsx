/** Original flat motifs in one or two colours. All decorative, so hidden from screen readers. */

const LEAF = 'M0 0C7 8 8 20 0 34C-8 20 -7 8 0 0Z';

/** One marigold head: a scalloped disc with a smaller one inside. */
function Bloom({ x, y, r }: { x: number; y: number; r: number }) {
  const scallops = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return <circle key={i} cx={x + Math.cos(a) * r * 0.68} cy={y + Math.sin(a) * r * 0.68} r={r * 0.36} />;
  });
  return <g className="bloom">{scallops}<circle cx={x} cy={y} r={r * 0.72} /><circle className="bloom-eye" cx={x} cy={y} r={r * 0.36} /></g>;
}

/** Door garland: swags of marigolds with mango leaves between them. Repeats to any width. */
export function Toran() {
  const W = 168;
  const swag = Array.from({ length: 9 }, (_, i) => {
    const t = (i + 1) / 10;
    return { x: t * W, y: 14 + 4 * 30 * t * (1 - t) };
  });
  return (
    <svg className="toran" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="toran" width={W} height="96" patternUnits="userSpaceOnUse">
          {[-1, 0, 1].map((n) => (
            <g key={n} transform={`translate(${W / 2 + n * W} 0)`}>
              {[-34, 0, 34].map((x) => <path key={x} className="leaf" d={LEAF} transform={`translate(${x} 5) rotate(${-x / 5}) scale(.95)`} />)}
            </g>
          ))}
          {[0, W].map((x) => (
            <g key={x}>
              <path className="leaf" d={LEAF} transform={`translate(${x} 50) scale(1.15)`} />
              {[16, 32, 48].map((y, i) => <Bloom key={y} x={x} y={y} r={9.5 - i} />)}
            </g>
          ))}
          {swag.map((p) => <Bloom key={p.x} x={p.x} y={p.y} r={8} />)}
          <rect className="rail" width={W} height="5" />
        </pattern>
      </defs>
      <rect width="100%" height="96" fill="url(#toran)" />
    </svg>
  );
}

const BRIDE_SCARF = 'M6 17C20 21 32 12 48 12C72 12 85 20 85 30C85 40 72 48 48 48C36 48 28 48 18 56';
const GROOM_SCARF = 'M134 17C120 21 108 12 92 12C68 12 55 20 55 30C55 40 68 48 92 48C104 48 112 48 122 56';
/** Gathbandhan: two wedding scarves looped through each other. */
export function Knot() {
  return (
    <svg className="knot" viewBox="0 0 140 60" aria-hidden="true" focusable="false">
      <path className="scarf" d={BRIDE_SCARF} />
      <path className="scarf-gap" d={GROOM_SCARF} />
      <path className="scarf groom" d={GROOM_SCARF} />
      {/* The first scarf again at the lower crossing, where it passes over, so the loops lock. */}
      <clipPath id="lower"><rect x="61" y="32" width="18" height="20" /></clipPath>
      <g clipPath="url(#lower)"><path className="scarf-gap" d={BRIDE_SCARF} /><path className="scarf" d={BRIDE_SCARF} /></g>
    </svg>
  );
}

/** The cusped top of a jharokha window. It sits on a panel of the same colour. */
export function Arch() {
  return (
    <svg className="arch" viewBox="0 0 400 88" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 89V74Q4 52 28 53Q34 34 62 36Q72 19 104 22Q118 8 150 11Q182 13 200 0Q218 13 250 11Q282 8 296 22Q328 19 338 36Q366 34 372 53Q396 52 400 74V89Z" />
    </svg>
  );
}

/** A thin line with one small lotus, used only between major sections. */
export function SectionBreak() {
  return (
    <div className="break" aria-hidden="true">
      <svg viewBox="0 0 48 26" focusable="false">
        <path d="M24 2C30 9 30 18 24 25C18 18 18 9 24 2Z" />
        <path d="M13 7C20 9 23 16 23 25C15 23 11 16 13 7ZM35 7C28 9 25 16 25 25C33 23 37 16 35 7Z" />
        <path d="M2 14C11 13 18 17 22 25C12 27 5 22 2 14ZM46 14C37 13 30 17 26 25C36 27 43 22 46 14Z" />
      </svg>
    </div>
  );
}
