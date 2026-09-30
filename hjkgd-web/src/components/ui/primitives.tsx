import Link from 'next/link';
import type { ReactNode, CSSProperties } from 'react';

/** Shared layout primitives. All colour comes from CSS variables, so these
 *  render correctly inside any domain's accent without knowing which. */

export function Container({
  children,
  size = 'default',
  className = '',
}: {
  children: ReactNode;
  size?: 'default' | 'wide' | 'narrow';
  className?: string;
}) {
  const max =
    size === 'wide' ? 'max-w-[1400px]' : size === 'narrow' ? 'max-w-[760px]' : 'max-w-[1180px]';
  return <div className={`mx-auto w-full ${max} px-6 md:px-10 ${className}`}>{children}</div>;
}

export type Tone = 'plain' | 'alt' | 'deep' | 'wash';

export function Band({
  tone = 'plain',
  children,
  className = '',
  id,
  style,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
  id?: string;
  style?: CSSProperties;
}) {
  const bg =
    tone === 'deep'
      ? 'bg-[var(--deep)] on-deep'
      : tone === 'alt'
        ? 'bg-[var(--bg-alt)]'
        : tone === 'wash'
          ? 'bg-[var(--wash)]'
          : 'bg-[var(--bg)]';
  return (
    <section id={id} style={style} className={`relative ${bg} ${className}`}>
      {children}
    </section>
  );
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  if (!children) return null;
  return <p className={`eyebrow ${className}`}>{children}</p>;
}

/** Pill button with a travelling dot. */
export function ActionButton({
  href,
  children,
  variant = 'accent',
  external,
}: {
  href: string;
  children: ReactNode;
  variant?: 'accent' | 'deep' | 'outline';
  external?: boolean;
}) {
  const base =
    'group inline-flex items-center justify-between gap-6 rounded-[var(--radius)] px-7 py-4 text-sm font-bold transition-all duration-300 min-w-[210px]';
  const styles =
    variant === 'deep'
      ? 'bg-[var(--deep)] text-[var(--on-deep)] hover:bg-[var(--deep-alt)]'
      : variant === 'outline'
        ? 'border border-current text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]'
        : 'bg-[var(--accent)] text-white hover:bg-[var(--accent-alt)] hover:shadow-lg hover:shadow-[var(--accent)]/25';

  const inner = (
    <>
      <span>{children}</span>
      <span
        aria-hidden
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/25 transition-transform duration-300 group-hover:translate-x-1"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
      </span>
    </>
  );

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${base} ${styles}`}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={`${base} ${styles}`}>
      {inner}
    </Link>
  );
}

export function ArrowLink({
  href,
  children,
  external,
}: {
  href: string;
  children: ReactNode;
  external?: boolean;
}) {
  const cls =
    'group inline-flex items-center gap-2 text-sm font-bold text-[var(--accent)] transition-colors hover:text-[var(--deep)]';
  const inner = (
    <>
      {children}
      <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
        →
      </span>
    </>
  );
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

/** Section heading pair used across most blocks. */
export function BlockHeading({
  eyebrow,
  heading,
  align = 'left',
  className = '',
}: {
  eyebrow?: string;
  heading?: string;
  align?: 'left' | 'center';
  className?: string;
}) {
  if (!eyebrow && !heading) return null;
  return (
    <header className={`${align === 'center' ? 'text-center' : ''} ${className}`}>
      {eyebrow ? <Eyebrow className="mb-4">{eyebrow}</Eyebrow> : null}
      {heading ? <h2 className="display text-3xl md:text-[2.75rem]">{heading}</h2> : null}
    </header>
  );
}
