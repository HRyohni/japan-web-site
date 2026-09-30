import type { CSSProperties, ReactNode } from 'react';
import {
  accentCssVars,
  siteCssVars,
  getDivision,
  type Division,
  type DivisionSlug,
} from '@/config/divisions';

/**
 * Site shell: sets the tokens shared by every page. There is exactly one of
 * these, around the whole site.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div
      style={siteCssVars() as CSSProperties}
      className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]"
    >
      {children}
    </div>
  );
}

/**
 * Re-tints a region with one domain's accent. Everything inside keeps the
 * site's ground and typography and only picks up the new --accent / --deep,
 * which is what makes the two domains read as parts of one site.
 */
export function AccentRegion({
  division,
  children,
  className = '',
  id,
}: {
  division: Division | DivisionSlug;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const d = typeof division === 'string' ? getDivision(division) : division;
  if (!d) return <>{children}</>;
  return (
    <div id={id} data-domain={d.slug} style={accentCssVars(d) as CSSProperties} className={className}>
      {children}
    </div>
  );
}
