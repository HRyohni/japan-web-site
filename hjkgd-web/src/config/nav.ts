import type { Locale } from '@/lib/i18n';

/**
 * One navigation for the whole site. The two domains are entries in it, not
 * separate menus - that is what keeps culture and business feeling like parts
 * of one organisation.
 */

export interface NavItem {
  /** Path relative to the locale root; '' is the home page. */
  href: string;
  label: Record<Locale, string>;
  /** Marks the domain entries, which get an accent dot in the menu. */
  domain?: 'gospodarsko' | 'kulturno';
}

export const SITE_NAV: NavItem[] = [
  { href: '', label: { hr: 'Naslovnica', en: 'Home', ja: 'ホーム' } },
  { href: 'o-nama', label: { hr: 'O društvu', en: 'About', ja: '協会について' } },
  {
    href: 'gospodarstvo',
    label: { hr: 'Gospodarstvo', en: 'Business', ja: '経済' },
    domain: 'gospodarsko',
  },
  {
    href: 'kultura',
    label: { hr: 'Kultura', en: 'Culture', ja: '文化' },
    domain: 'kulturno',
  },
  { href: 'vijesti', label: { hr: 'Vijesti', en: 'News', ja: 'ニュース' } },
  { href: 'bilteni', label: { hr: 'Bilteni', en: 'Bulletins', ja: '会報' } },
];

export const CONTACT_ITEM: NavItem = {
  href: 'kontakt',
  label: { hr: 'Kontakt', en: 'Contact', ja: 'お問い合わせ' },
};
