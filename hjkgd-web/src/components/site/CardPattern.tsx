/**
 * Placeholder artwork for a card that has no cover photo.
 *
 * A card with no picture used to render a flat wash of the domain's red, which read
 * as a loading failure rather than as a deliberate blank. These are traditional
 * ornaments instead — three Japanese, three Croatian — drawn as SVG patterns so they
 * cost nothing to serve, scale to any card size, and pick up the domain's own accent
 * through var(--accent) wherever they sit.
 *
 * ── Which one a card gets ────────────────────────────────────────────────────────
 * Chosen by hashing the card's slug, NOT by Math.random(). The page is server
 * rendered: a random pick would draw one ornament on the server and a different one
 * in the browser, which React reports as a hydration mismatch, and the ornament would
 * change on every refresh. Hashing the slug spreads them just as evenly while keeping
 * each card's ornament its own — the same article always wears the same pattern.
 *
 * ── Not included ────────────────────────────────────────────────────────────────
 * The rising-sun rays (asahi) and the sayagata key-fret are both common in Japanese
 * ornament and both read as something else entirely outside Japan — a military flag
 * and a swastika. Neither belongs on a friendship society's website.
 */

export const CARD_PATTERNS = [
  'seigaiha',
  'shippo',
  'yagasuri',
  'pleter',
  'sahovnica',
  'vez',
] as const;

export type CardPatternName = (typeof CARD_PATTERNS)[number];

/**
 * FNV-1a over the seed. Any stable hash would do; what matters is that it is pure,
 * runs identically on the server and in the browser, and does not depend on the
 * card's position in the list — reordering the news must not reshuffle the artwork.
 */
function hash(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function patternFor(seed: string): CardPatternName {
  return CARD_PATTERNS[hash(seed) % CARD_PATTERNS.length];
}

/** The repeating tile, per ornament. Stroke and fill inherit from the <g> around them. */
function tile(name: CardPatternName) {
  switch (name) {
    // 青海波 — overlapping scallops, "the blue sea waves". Concentric half-circles,
    // each row offset by half a tile so the crests interlock.
    case 'seigaiha':
      return {
        size: [48, 24] as const,
        body: (
          <g fill="none" strokeWidth={1.25}>
            {[0, 24, 48].map((cx) => (
              <g key={cx}>
                {[24, 18, 12, 6].map((r) => (
                  <path key={r} d={`M ${cx - r} 24 A ${r} ${r} 0 0 1 ${cx + r} 24`} />
                ))}
              </g>
            ))}
          </g>
        ),
      };

    // 七宝 — the "seven treasures": circles overlapping at the quarter points, so the
    // eye reads the lens shapes between them rather than the circles themselves.
    case 'shippo':
      return {
        size: [32, 32] as const,
        body: (
          <g fill="none" strokeWidth={1.25}>
            {[
              [0, 0],
              [32, 0],
              [0, 32],
              [32, 32],
              [16, 16],
            ].map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={16} />
            ))}
          </g>
        ),
      };

    // 矢絣 — arrow fletching, the pattern of a kimono worn to school. Chevrons in two
    // offset rows.
    case 'yagasuri':
      return {
        size: [28, 28] as const,
        body: (
          <g fill="none" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
            <path d="M0 14 L14 0 L28 14" />
            <path d="M0 28 L14 14 L28 28" />
            <path d="M0 0 L14 -14 L28 0" />
          </g>
        ),
      };

    // Pleter — the Croatian interlace of the early medieval stonework: two sets of
    // bands crossing at a right angle, drawn as a weave rather than a plain grid.
    case 'pleter':
      return {
        size: [36, 36] as const,
        body: (
          <g fill="none" strokeWidth={2.2} strokeLinecap="round">
            <path d="M-6 12 L12 -6 M-6 30 L30 -6 M12 42 L42 12 M30 42 L42 30" />
            <path d="M-6 24 L24 54 M-6 6 L42 54 M6 -6 L54 42 M24 -6 L54 24" />
          </g>
        ),
      };

    // Šahovnica — the chequer, at a diagonal and at a whisper, so it reads as texture
    // rather than as the coat of arms.
    case 'sahovnica':
      return {
        size: [28, 28] as const,
        body: (
          <g stroke="none">
            <rect x={0} y={0} width={14} height={14} />
            <rect x={14} y={14} width={14} height={14} />
          </g>
        ),
      };

    // Vez — the cross-stitch of Slavonian and Posavina embroidery: a cross and a
    // diamond repeating on a square count.
    case 'vez':
      return {
        size: [32, 32] as const,
        body: (
          <g fill="none" strokeWidth={1.8} strokeLinecap="round">
            <path d="M8 2 L8 14 M2 8 L14 8" />
            <path d="M24 18 L24 30 M18 24 L30 24" />
            <path d="M24 2 L30 8 L24 14 L18 8 Z" />
            <path d="M8 18 L14 24 L8 30 L2 24 Z" />
          </g>
        ),
      };
  }
}

/**
 * Fills its container. Decorative only — aria-hidden, and the card's heading already
 * says what the card is, so there is nothing here for a screen reader to miss.
 */
export function CardPattern({
  seed,
  className = '',
  name,
}: {
  /** Usually the post slug: stable, unique, and already to hand. */
  seed: string;
  className?: string;
  /** Force one ornament instead of deriving it — for previews. */
  name?: CardPatternName;
}) {
  const picked = name ?? patternFor(seed);
  const { size, body } = tile(picked);
  // Unique per card: two <pattern> elements sharing an id would leave every card
  // after the first drawing the first card's ornament.
  const id = `hjkgd-${picked}-${hash(seed).toString(36)}`;

  return (
    <svg
      aria-hidden
      className={className}
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 160 100"
    >
      <defs>
        <pattern id={id} width={size[0]} height={size[1]} patternUnits="userSpaceOnUse">
          {/* One group carries the colour for every ornament, so a tile only ever
              describes its geometry. 0.28 keeps it a texture behind the card title
              rather than a picture competing with it. */}
          <g stroke="var(--accent)" fill="var(--accent)" opacity={0.28}>
            {body}
          </g>
        </pattern>
      </defs>
      <rect width="160" height="100" fill="var(--wash)" />
      <rect width="160" height="100" fill={`url(#${id})`} />
    </svg>
  );
}
