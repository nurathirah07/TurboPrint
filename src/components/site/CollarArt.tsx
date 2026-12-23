/**
 * Line drawings of the collar styles, redrawn from the owner's reference sheets so they share
 * one hand: a 120×100 box, 1.5px ink strokes, round joins, no shading.
 *
 * Each collar is drawn in layers:
 *   outline  the collar's outer edge (also the clip for the band lines)
 *   band     seams and inserts on the band, clipped to the outline so they end exactly on it
 *   opening  the neck hole, filled with the tile colour so band lines never show through it
 *   below    plackets, buttons and zips that run down the body under the collar
 */

type Art = {
  outline: string;
  band?: string[];
  opening?: string;
  below?: string[];
  buttons?: [number, number][];
  zip?: { from: number; to: number };
};

// Shared shapes
const ringSmall = {
  outline: "M22,22 C22,12 34,10 44,12 Q60,15 76,12 C86,10 98,12 98,22 C98,42 80,58 60,58 C40,58 22,42 22,22 Z",
  opening: "M33,23 Q60,29 87,23 C87,38 74,48 60,48 C46,48 33,38 33,23 Z",
};
const ringWide = "M18,26 C18,14 30,12 40,14 Q60,18 80,14 C90,12 102,14 102,26 C102,52 82,86 60,86 C38,86 18,52 18,26 Z";
const stand = "M24,24 C24,10 96,10 96,24 L96,34 C96,46 78,54 66,56 L54,56 C42,54 24,46 24,34 Z";
const standSlot = "M30,24 C30,15 90,15 90,24 C90,31 76,36 65,37 L65,56 L55,56 L55,37 C44,36 30,31 30,24 Z";
const placket = "M54,56 L54,93 L66,93 L66,56";

// Retro collars: a back stand, two collar wings and a V front. Only the bottom of the V changes.
// `front` runs from the right wing (74,52) to the left wing (46,52); `bottom` closes the neck hole
// from (70,50) back to (50,50).
const retro = (front: string, bottom: string, band: string[] = []): Art => ({
  outline: `M36,16 Q60,10 84,16 L100,22 Q108,25 106,32 L94,60 L74,52 ${front} L46,52 L26,60 L14,32 Q12,25 20,22 Z`,
  // The sides arrive at (70,50) / (50,50) already heading down the V, so there's no kink
  opening: `M38,24 Q60,19 82,24 C80,36 72.6,45 70,50 ${bottom} L50,50 C47.4,45 40,36 38,24 Z`,
  band: ["M36,16 L38,24", "M84,16 L82,24", ...band],
});

const ART: Record<string, Art> = {
  // Round neck
  R01: { ...ringSmall, zip: { from: 48, to: 94 } },
  R02: { ...ringSmall, below: ["M54,48 L54,90 L66,90 L66,48"], buttons: [[60, 64], [60, 79]] },
  R03: {
    outline: ringWide,
    opening: "M32,27 Q60,34 88,27 C88,41 82,54 76,62 L44,62 C38,54 32,41 32,27 Z",
    band: ["M44,62 L44,100", "M76,62 L76,100"],
  },
  // A wide, shallow ring; the left band end lies over the right one, its edge sweeping from the
  // outer edge just left of centre up into the inner edge on the right
  R04: {
    outline: "M14,26 C14,16 22,14 30,17 Q60,26 90,17 C98,14 106,16 106,26 C106,52 86,80 60,80 C34,80 14,52 14,26 Z",
    opening: "M27,30 Q60,38 93,30 C93,52 76,66 60,66 C44,66 27,52 27,30 Z",
    band: ["M44,81.5 C56,75 66.2,66.6 74.2,62.4"],
  },

  // V-neck
  V01: {
    outline: "M30,14 L90,14 L102,24 L90,74 L60,84 L30,74 L18,24 Z",
    band: ["M37,10 L51,90", "M83,10 L69,90", "M41.6,36 L78.4,36", "M45.8,60 L74.2,60"],
  },
  V02: {
    outline: "M34,14 L86,14 L102,24 L92,76 L60,86 L28,76 L18,24 Z",
    band: ["M42,10 L50,60", "M78,10 L70,60", "M43.9,22 L76.1,22", "M0,60 L120,60"],
  },
  V03: {
    outline: "M20,22 C20,13 30,11 38,14 Q60,20 82,14 C90,11 100,13 100,22 C100,34 80,66 70,82 C67,87 53,87 50,82 C40,66 20,34 20,22 Z",
    opening: "M34,23 Q60,30 86,23 C80,40 68,62 61,81 L59,81 C52,62 40,40 34,23 Z",
    band: ["M60,78 L60,100"],
  },
  V04: {
    outline: "M28,14 L92,14 L104,24 L60,92 L16,24 Z",
    opening: "M34,20 Q60,27 86,20 L68,56 L52,56 Z",
    band: ["M0,56 L120,56"],
  },
  V05: {
    outline: "M24,20 C24,13 32,11 40,13 Q60,18 80,13 C88,11 96,13 96,20 C96,30 82,62 74,82 L46,82 C38,62 24,30 24,20 Z",
    opening: "M36,22 Q60,28 84,22 L68,58 L52,58 Z",
    band: ["M0,58 L120,58"],
  },
  V06: {
    outline: "M20,22 C20,13 30,11 38,13 Q60,19 82,13 C90,11 100,13 100,22 C100,46 80,84 60,86 C40,84 20,46 20,22 Z",
    opening: "M34,24 Q60,31 86,24 C84,40 76,54 70,64 L50,64 C44,54 36,40 34,24 Z",
    band: ["M50,64 L50,100", "M70,64 L70,100"],
  },

  // Retro collars
  C01: retro("L60,78", "L66.1,57 L53.9,57", ["M53.9,57 L60,68 L66.1,57"]), // insert in a V band
  C02: retro("L67,56 L60,68 L53,56", "L67,56 L53,56"), // V-line: just the small insert
  C03: retro("L66,68 L54,68", "L65,56 L55,56", ["M55,56 L60,62 L65,56", "M60,62 L60,74"]), // end: flat, ends meet
  C04: retro("L60,78", "L60,62.9", ["M50,50 L70,75.9"]), // cross: left end over the right
  C05: retro("L60,84", "L60,70"), // no insert: open V

  // Mandarin & collared
  M01: { outline: stand, opening: standSlot, below: [placket], buttons: [[60, 68], [60, 83]] },
  M02: { outline: stand, opening: standSlot, below: [placket, "M62,58 L62,91"] },
  M03: {
    outline: stand,
    opening: "M30,24 C30,15 90,15 90,24 C90,32 72,37 60,37 C48,37 30,32 30,24 Z",
    zip: { from: 37, to: 94 },
  },
  M04: {
    outline: "M28,26 C28,12 92,12 92,26 L88,58 L62,46 L58,46 L32,58 Z",
    opening: "M36,26 C36,17 84,17 84,26 C84,34 70,42 60,44 C50,42 36,34 36,26 Z",
    band: ["M36,30 L33,54", "M84,30 L87,54"],
    zip: { from: 46, to: 94 },
  },
};

const line = { vectorEffect: "non-scaling-stroke" } as const;

/** Whether a collar code has a line drawing (a new collar without one needs an uploaded photo) */
export const hasCollarArt = (code: string) => code in ART;

export function CollarArt({ code, className }: { code: string; className?: string }) {
  const art = ART[code];
  if (!art) return null;
  const clip = `collar-clip-${code}`;

  return (
    <svg
      viewBox="0 0 120 100"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <clipPath id={clip}>
          <path d={art.outline} />
        </clipPath>
      </defs>

      {art.band && (
        <g clipPath={`url(#${clip})`}>
          {art.band.map((d) => <path key={d} d={d} style={line} />)}
        </g>
      )}
      {art.opening && <path d={art.opening} className="fill-surface" style={line} />}

      {art.below?.map((d) => <path key={d} d={d} className="fill-surface" style={line} />)}
      {art.buttons?.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.4} style={line} />)}
      {art.zip && <Zip {...art.zip} />}

      <path d={art.outline} style={line} />
    </svg>
  );
}

/** A zip down the centre front: two tape edges, a run of teeth and the pull. */
function Zip({ from, to }: { from: number; to: number }) {
  return (
    <g>
      <path d={`M57,${from} L57,${to} L63,${to} L63,${from}`} className="fill-surface" style={line} />
      <path d={`M60,${from + 13} L60,${to - 3}`} strokeWidth={3} strokeLinecap="butt" strokeDasharray="1 1.6" className="opacity-60" />
      <rect x={56} y={from + 2} width={8} height={10} rx={1.5} className="fill-surface" style={line} />
    </g>
  );
}
