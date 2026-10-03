import type { Locale } from '@/lib/i18n';

/**
 * Kostur glavnog izbornika.
 *
 * Ovdje stoje samo stavke koje nisu obične stranice: naslovnica, dva odjela i
 * vijesti. Zajedničke stranice („Cijela stranica” u CMS-u) dolaze iz baze i
 * umeću se među njih po svom redoslijedu — vidi `buildNav` u lib/nav.ts.
 * Tako nova stranica stvorena u CMS-u sama dođe u izbornik.
 */

export interface NavItem {
  /** Putanja relativna na jezik; '' je naslovnica. */
  href: string;
  label: Record<Locale, string>;
  /** Označava dva odjela, koja u izborniku nose svoj znak. */
  domain?: 'gospodarsko' | 'kulturno';
  /** Mjesto u izborniku; stranice iz baze imaju svoj „redoslijed”. */
  order: number;
}

export const NAV_SKELETON: NavItem[] = [
  { href: '', label: { hr: 'Naslovnica', en: 'Home', ja: 'ホーム' }, order: 0 },
  {
    href: 'gospodarstvo',
    label: { hr: 'Gospodarstvo', en: 'Business', ja: '経済' },
    domain: 'gospodarsko',
    order: 20,
  },
  {
    href: 'kultura',
    label: { hr: 'Kultura', en: 'Culture', ja: '文化' },
    domain: 'kulturno',
    order: 21,
  },
  { href: 'vijesti', label: { hr: 'Vijesti', en: 'News', ja: 'ニュース' }, order: 30 },
];

export const CONTACT_ITEM = {
  href: 'kontakt',
  label: { hr: 'Kontakt', en: 'Contact', ja: 'お問い合わせ' } as Record<Locale, string>,
};
