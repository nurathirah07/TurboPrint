import type { Cut, Dimension, Unit } from "@/lib/guide";
import { useI18n } from "@/lib/i18n/client";

/**
 * Flat front view of the chosen cut with its three measurements drawn on: chest (armpit to armpit),
 * length (from the shoulder beside the collar down to the hem) and sleeve (shoulder seam to cuff).
 * The values follow the size picked in the table; the measurement being pointed at in the table
 * turns blue here. Decorative: everything it shows is also in the table and the line under it.
 */

type Pt = [number, number];
type Dim = { key: Dimension; a: Pt; b: Pt; n: Pt; at?: number };

// Neck rib: front seam, front opening, and the back of the collar seen through the opening
const NECK = ["M142,42 Q180,92 218,42", "M150,42 Q180,78 210,42", "M150,42 Q180,40 210,42"];

// Drawn to the adult M proportions (about 8.3 units to the inch): chest 20, length 27 (Muslimah 35),
// sleeve 8 (long 22), so the three cuts compare honestly side by side.
// `shift` centres each cut in the same box, so switching cut never changes the panel's height.
const SHAPES: Record<Cut, { outline: string; details: string[]; sleeve: [Pt, Pt]; hem: number; shift: number }> = {
  "short-sleeve": {
    shift: 34,
    outline: "M142,42 L92,60 L53,118 L90,142 L96,122 L98,266 L262,266 L264,122 L270,142 L307,118 L268,60 L218,42 Q180,26 142,42 Z",
    details: [...NECK, "M50.8,107 L101.2,139.8", "M309.2,107 L258.8,139.8", "M80,257 L280,257"],
    sleeve: [[92, 60], [53, 118]],
    hem: 266,
  },
  "long-sleeve": {
    shift: 34,
    outline: "M142,42 L92,60 L30,232 L58,242 L96,128 L98,266 L262,266 L264,128 L302,242 L330,232 L268,60 L218,42 Q180,26 142,42 Z",
    details: [...NECK, "M26.6,218 L69.6,233.4", "M333.4,218 L290.4,233.4", "M80,257 L280,257"],
    sleeve: [[92, 60], [30, 232]],
    hem: 266,
  },
  // Longer body, curved hem and side slits
  muslimah: {
    shift: -4,
    outline: "M142,42 L92,60 L30,232 L58,242 L96,128 L92,296 L90,326 Q180,350 270,326 L268,296 L264,128 L302,242 L330,232 L268,60 L218,42 Q180,26 142,42 Z",
    details: [...NECK, "M26.6,218 L69.6,233.4", "M333.4,218 L290.4,233.4", "M70,316 Q180,340 290,316", "M92,296 L99,296", "M268,296 L261,296"],
    sleeve: [[92, 60], [30, 232]],
    hem: 335,
  },
};

/** A measurement line running beside an edge, `gap` units outside it. */
function besideEdge(key: Dimension, [a, b]: [Pt, Pt], gap: number): Dim {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const n: Pt = [-dy / len, dx / len];
  return { key, a: [a[0] + n[0] * gap, a[1] + n[1] * gap], b: [b[0] + n[0] * gap, b[1] + n[1] * gap], n };
}

const dimsFor = (cut: Cut): Dim[] => [
  // Chest label sits left of centre and the length label low, so neither crosses the other line
  { key: "chest", a: [96.5, 136], b: [263.5, 136], n: [0, -1], at: 0.38 },
  { key: "length", a: [226, 45], b: [226, SHAPES[cut].hem], n: [-1, 0], at: 0.68 },
  besideEdge("sleeve", SHAPES[cut].sleeve, 14),
];

const fixed = { vectorEffect: "non-scaling-stroke" } as const;
const p = ([x, y]: Pt) => `${x.toFixed(1)},${y.toFixed(1)}`;

export function MeasureDiagram({
  cut,
  values,
  unit,
  active,
}: {
  cut: Cut;
  values: Record<Dimension, string>;
  unit: Unit;
  active: Dimension | null;
}) {
  const shape = SHAPES[cut];
  const { t } = useI18n();

  return (
    <svg viewBox="-16 0 392 362" className="h-auto w-full" aria-hidden="true">
      <defs>
        <clipPath id="measure-outline">
          <path d={shape.outline} />
        </clipPath>
      </defs>

      {/* Moved as a whole; the fade below runs on an inner group, as a CSS transform would replace this one */}
      <g transform={`translate(0 ${shape.shift})`}>
      {/* The garment: keyed by cut so a new outline fades in */}
      <g key={cut} className="animate-[fade-in_200ms_var(--ease-enter)]" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <g clipPath="url(#measure-outline)" className="text-fg-subtle" strokeWidth={1}>
          {shape.details.map((d) => <path key={d} d={d} style={fixed} />)}
        </g>
        <path d={shape.outline} className="text-fg" strokeWidth={1.5} style={fixed} />
      </g>

      {dimsFor(cut).map((dim) => {
        const on = active === dim.key;
        const [nx, ny] = dim.n;
        const tick = (pt: Pt) => `M${p([pt[0] + nx * 6, pt[1] + ny * 6])} L${p([pt[0] - nx * 6, pt[1] - ny * 6])}`;
        // Label: along the line, on its outer side, reading upwards
        const along = dim.at ?? 0.5;
        const x = dim.a[0] + (dim.b[0] - dim.a[0]) * along + nx * 9;
        const y = dim.a[1] + (dim.b[1] - dim.a[1]) * along + ny * 9;
        const angle = (Math.atan2(nx, -ny) * 180) / Math.PI;

        return (
          <g key={dim.key}>
            <g
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth={on ? 1.5 : 1}
              className={`transition-colors duration-150 ${on ? "text-primary" : "text-fg-subtle"}`}
            >
              <path d={`M${p(dim.a)} L${p(dim.b)}`} strokeDasharray={on ? undefined : "4 4"} style={fixed} />
              <path d={tick(dim.a)} style={fixed} />
              <path d={tick(dim.b)} style={fixed} />
            </g>
            <text
              transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`}
              textAnchor="middle"
              className={`font-sans transition-colors duration-150 ${on ? "fill-primary-text" : "fill-fg-muted"}`}
              fontSize={13}
            >
              {t.guide[dim.key]}
              <tspan dx={6} className="fill-fg font-display" fontSize={22}>
                {values[dim.key]}
              </tspan>
              <tspan dx={3}>{unit}</tspan>
            </text>
          </g>
        );
      })}
      </g>
    </svg>
  );
}
