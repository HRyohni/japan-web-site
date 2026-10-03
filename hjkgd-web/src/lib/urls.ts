import { DIVISIONS, isDivisionSlug } from '@/config/divisions';
import { DEFAULT_LOCALE, type Locale } from './i18n';

/**
 * Javne adrese sadrzaja, na jednom mjestu.
 *
 * Admin i javna strana moraju racunati iste adrese. Dok je to bilo
 * raspisano na vise mjesta, linkovi "Pogledaj na stranici" su nakon
 * promjene strukture ruta pokazivali na stare /hr/<drustvo>/... putanje.
 */

/** Objave zive na /<jezik>/vijesti/<slug>, bez obzira na drustvo. */
export function postUrl(slug: string, locale: Locale = DEFAULT_LOCALE): string {
  return `/${locale}/vijesti/${slug}`;
}

/**
 * Odjeli zive na /<jezik>/odjeli/<slug>.
 *
 * Do listopada 2026. je to bilo /sekcije/, pa next.config.mjs trajno
 * preusmjerava staru adresu — vanjski linkovi i linkovi upisani u bazu
 * prije preimenovanja i dalje rade.
 */
export function sectionUrl(slug: string, locale: Locale = DEFAULT_LOCALE): string {
  return `/${locale}/odjeli/${slug}`;
}

/** Naslovnica drustva: gospodarsko -> /hr/gospodarstvo, kulturno -> /hr/kultura. */
export function divisionUrl(division: string, locale: Locale = DEFAULT_LOCALE): string {
  return isDivisionSlug(division) ? `/${locale}/${DIVISIONS[division].path}` : `/${locale}`;
}

/**
 * Stranica iz CMS-a. Mora pratiti razrjesavanje u app/[locale]/[slug]:
 *
 *   site/index          -> /hr
 *   site/o-nama         -> /hr/o-nama
 *   gospodarsko/index   -> /hr/gospodarstvo
 *   kulturno/zdralovi   -> /hr/zdralovi        (podstranica drustva)
 */
export function pageUrl(
  division: string,
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  if (slug === 'index') {
    return isDivisionSlug(division) ? divisionUrl(division, locale) : `/${locale}`;
  }
  return `/${locale}/${slug}`;
}
