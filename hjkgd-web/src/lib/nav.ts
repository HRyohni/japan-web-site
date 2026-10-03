import 'server-only';

import { DIVISIONS } from '@/config/divisions';
import { NAV_SKELETON, CONTACT_ITEM } from '@/config/nav';
import { navPages } from './repo';
import { pick, type Locale } from './i18n';

/**
 * Glavni izbornik: nepromjenjivi kostur + zajedničke stranice iz baze.
 *
 * Stranica stvorena u CMS-u pod „Cijela stranica” pojavi se ovdje sama, pa
 * izbornik ne treba dirati u kodu. Mjesto joj određuje polje „Redoslijed u
 * izborniku”, a sakriva se kvačicom „Prikaži u izborniku”.
 */

export interface ResolvedNavItem {
  href: string;
  label: string;
  dot?: { color: string; kind: 'disc' | 'ring' };
}

export function buildNav(locale: Locale): ResolvedNavItem[] {
  const base = `/${locale}`;

  const fixed = NAV_SKELETON.map((item) => ({
    order: item.order,
    href: item.href ? `${base}/${item.href}` : base,
    label: pick(item.label, locale),
    dot: item.domain
      ? {
          color: DIVISIONS[item.domain].accent.accent,
          kind: DIVISIONS[item.domain].mark,
        }
      : undefined,
  }));

  const fromDb = navPages().map((p) => ({
    order: p.navOrder,
    href: `${base}/${p.slug}`,
    label: pick(p.title, locale) || p.slug,
    dot: undefined,
  }));

  return [...fixed, ...fromDb]
    .sort((a, b) => a.order - b.order)
    .map(({ order: _order, ...rest }) => rest);
}

/** Gumb „Kontakt”, koji stoji odvojeno od ostatka izbornika. */
export function contactNavItem(locale: Locale) {
  return {
    href: `/${locale}/${CONTACT_ITEM.href}`,
    label: pick(CONTACT_ITEM.label, locale),
  };
}
