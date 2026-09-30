/**
 * "Hinomaru" motif set.
 *
 * One shape carries the whole site: a circle. It appears solid for culture
 * and outlined for business, which is how the two domains are told apart —
 * the hue barely changes, so the site never splits into two identities.
 *
 * All geometry is hand-authored here and hidden from assistive tech.
 */

export type MotifKind = 'disc' | 'ring';

/**
 * Mali crveno-bijeli modul: dva puna i dva prazna polja, isti odnos kao
 * kvadranti u znaku drustva. Krug u pozadini stoji za Japan, ovaj kvadrat
 * za Hrvatsku — namjerno apstraktan i sitan, kao nagovjestaj, ne kao grb.
 */
function CheckerBlock({
  x,
  y,
  cell = 30,
  rotate = 0,
  opacity = 1,
}: {
  x: number;
  y: number;
  cell?: number;
  rotate?: number;
  opacity?: number;
}) {
  const r = Math.max(2, cell * 0.12);
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rotate} ${cell} ${cell})`}
      opacity={opacity}
    >
      <rect x={0} y={0} width={cell} height={cell} rx={r} fill="var(--accent)" />
      <rect
        x={cell}
        y={0}
        width={cell}
        height={cell}
        rx={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={1.5}
      />
      <rect
        x={0}
        y={cell}
        width={cell}
        height={cell}
        rx={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={1.5}
      />
      <rect x={cell} y={cell} width={cell} height={cell} rx={r} fill="var(--accent)" />
    </g>
  );
}

/**
 * Hero backdrop: one large circle bleeding off the right edge, with a thin
 * companion overlapping it. Flat colour, no gradients - the restraint is what
 * makes the red read as expensive rather than loud.
 */
export function Motif({
  kind = 'disc',
  className = '',
}: {
  kind?: MotifKind;
  className?: string;
}) {
  const solid = kind === 'disc';
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 720"
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      {solid ? (
        <>
          <circle cx="1190" cy="300" r="286" fill="var(--accent)" />
          <circle
            cx="965"
            cy="452"
            r="118"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.5"
            opacity="0.55"
          />
        </>
      ) : (
        <>
          <circle
            cx="1190"
            cy="300"
            r="284"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
          />
          <circle cx="965" cy="452" r="86" fill="var(--accent)" opacity="0.9" />
        </>
      )}

      {/* Hrvatski protuteg japanskom krugu. Stoji u praznini lijevo od kruga,
          dovoljno daleko da se s njim ne dodiruje. */}
      <CheckerBlock x={762} y={118} cell={30} rotate={8} opacity={0.85} />
    </svg>
  );
}

/**
 * The domain's signature mark, used at the head of a domain band.
 * Solid = culture, outlined = business.
 */
export function DomainMark({
  kind,
  size = 64,
  className = '',
}: {
  kind: MotifKind;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`block shrink-0 rounded-full ${className}`}
      style={
        kind === 'disc'
          ? { width: size, height: size, background: 'var(--accent)' }
          : {
              width: size,
              height: size,
              border: `3px solid var(--accent)`,
            }
      }
    />
  );
}

/**
 * The society's mark, taken from its letterhead, followed by the initials.
 *
 * The artwork carries its own dark frame, which disappears against the dark
 * footer — so on that ground it sits on a small white plate, the way a
 * printed logo would be reversed out.
 */
export function HjkgdMark({
  className = '',
  showText = true,
  tone = 'ink',
  size = 34,
}: {
  className?: string;
  showText?: boolean;
  tone?: 'ink' | 'onDeep';
  size?: number;
}) {
  const onDeep = tone === 'onDeep';
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hjkgd-logo.png"
        alt="Hrvatsko-japansko kulturno i gospodarsko društvo"
        width={size}
        height={size}
        className={`block shrink-0 object-contain ${
          onDeep ? 'rounded-[5px] bg-white p-[3px]' : ''
        }`}
        style={{ width: size, height: size }}
      />
      {showText ? (
        <span
          className="text-[1.05rem] font-extrabold tracking-[-0.015em]"
          style={{
            fontFamily: 'var(--font-display)',
            color: onDeep ? 'var(--on-deep)' : 'var(--ink)',
          }}
        >
          HJKGD
        </span>
      ) : null}
    </span>
  );
}

/** Thin accent rule used to open sections. */
export function AccentRule({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`block h-[3px] w-12 rounded-full bg-[var(--accent)] ${className}`}
    />
  );
}
