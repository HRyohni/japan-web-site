/**
 * Three locales, matching the original site (hrvatski / 日本語 / english).
 * Croatian is the default and the only locale guaranteed to be complete;
 * `pick` falls back to it whenever a translation is missing.
 */

export const LOCALES = ['hr', 'en', 'ja'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'hr';

export const LOCALE_LABELS: Record<Locale, string> = {
  hr: 'hrvatski',
  en: 'english',
  ja: '日本語',
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** Read a localised value, falling back to Croatian then to any present value. */
export function pick(
  field: Partial<Record<Locale, string | null | undefined>> | null | undefined,
  locale: Locale,
): string {
  if (!field) return '';
  const wanted = field[locale];
  if (wanted && wanted.trim()) return wanted;
  const fallback = field[DEFAULT_LOCALE];
  if (fallback && fallback.trim()) return fallback;
  for (const l of LOCALES) {
    const v = field[l];
    if (v && v.trim()) return v;
  }
  return '';
}

type Dict = Record<string, Record<Locale, string>>;

/** UI chrome strings. Content strings live in the database. */
const STRINGS: Dict = {
  'nav.admin': { hr: 'Uredi', en: 'Admin', ja: '管理' },
  'nav.divisions': { hr: 'Društva', en: 'Divisions', ja: '部門' },
  'nav.menu': { hr: 'Meni', en: 'Menu', ja: 'メニュー' },
  'nav.close': { hr: 'Zatvori', en: 'Close', ja: '閉じる' },

  'common.readMore': { hr: 'Pročitaj više', en: 'Read more', ja: '詳しく見る' },
  'common.allNews': { hr: 'Sve vijesti', en: 'All news', ja: 'ニュース一覧' },
  'common.back': { hr: 'Natrag', en: 'Back', ja: '戻る' },
  'common.scroll': {
    hr: 'LISTAJ DALJE',
    en: 'SCROLL TO DISCOVER',
    ja: 'SCROLL TO DISCOVER',
  },
  'common.download': { hr: 'Preuzmi PDF', en: 'Download PDF', ja: 'PDFを開く' },
  'common.noPosts': {
    hr: 'Još nema objava u ovoj rubrici.',
    en: 'No posts here yet.',
    ja: 'まだ投稿がありません。',
  },
  'common.published': { hr: 'Objavljeno', en: 'Published', ja: '公開日' },
  'common.archive': { hr: 'Arhiva', en: 'Archive', ja: 'アーカイブ' },
  'common.pageNotFound': {
    hr: 'Stranica nije nađena',
    en: 'Page not found',
    ja: 'ページが見つかりません',
  },

  'news.eyebrow': { hr: 'NOVOSTI', en: 'NEWS', ja: 'ニュース' },
  'news.latest': { hr: 'Najnovije', en: 'Latest', ja: '最新情報' },

  'division.switch': {
    hr: 'Drugo društvo',
    en: 'Other division',
    ja: '別の部門',
  },
  'division.visit': { hr: 'Otvori društvo', en: 'Enter division', ja: '部門を見る' },

  'portal.eyebrow': {
    hr: 'OSNOVANO 2001.',
    en: 'FOUNDED 2001',
    ja: '2001年設立',
  },
  'portal.choose': {
    hr: 'Odaberite društvo',
    en: 'Choose a division',
    ja: '部門をお選びください',
  },

  'footer.contact': { hr: 'Kontakt', en: 'Contact', ja: '連絡先' },
  'footer.links': { hr: 'Korisni linkovi', en: 'Useful links', ja: 'リンク' },
  'footer.rights': {
    hr: 'Sva prava pridržana.',
    en: 'All rights reserved.',
    ja: 'All rights reserved.',
  },
};

export function t(key: string, locale: Locale): string {
  const entry = STRINGS[key];
  if (!entry) return key;
  return entry[locale] || entry[DEFAULT_LOCALE] || key;
}

/** Format an ISO date for display, per locale. */
export function formatDate(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const tag = locale === 'ja' ? 'ja-JP' : locale === 'en' ? 'en-GB' : 'hr-HR';
  return new Intl.DateTimeFormat(tag, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
}
