/**
 * Domain registry — "Hinomaru" design.
 *
 * The whole site is white and near-black, with red used sparingly. The two
 * domains are NOT separated by hue: both are red. They are told apart by how
 * the same circular mark is drawn — culture gets a solid disc, business an
 * outlined ring — plus a lighter and a deeper step of the same red.
 *
 * That keeps the site reading as one identity (what was asked for) while the
 * split stays obvious at a glance.
 */

import type { Locale } from '@/lib/i18n';

export type DivisionSlug = 'gospodarsko' | 'kulturno';

/** Tokens shared by the entire site. */
export const SITE_THEME = {
  /** Warm off-white page ground. */
  bg: '#fbfaf9',
  /** Pure white, used for raised bands so they lift off the ground. */
  bgAlt: '#ffffff',
  ink: '#141111',
  inkMuted: '#7a7270',
  line: '#ece7e5',
  fontDisplay: "Manrope, 'Noto Sans JP', 'Segoe UI', system-ui, sans-serif",
  fontBody: "Manrope, 'Noto Sans JP', 'Segoe UI', system-ui, sans-serif",
  radius: '999px',
  eyebrowTracking: '0.3em',
} as const;

/** How a domain's circular mark is drawn. */
export type DomainMarkKind = 'disc' | 'ring';

export interface DivisionAccent {
  accent: string;
  accentAlt: string;
  /** Dark bands are near-black for both domains, as in the reference. */
  deep: string;
  deepAlt: string;
  onDeep: string;
  /** Barely-there red tint for soft domain bands. */
  wash: string;
}

export interface Division {
  slug: DivisionSlug;
  path: string;
  name: Record<Locale, string>;
  fullName: Record<Locale, string>;
  tagline: Record<Locale, string>;
  intro: Record<Locale, string>;
  /** Solid disc or outlined ring — this is the domain's signature. */
  mark: DomainMarkKind;
  accent: DivisionAccent;
  sections: string[];
}

const INK_DEEP = '#141111';
const INK_DEEP_ALT = '#2a2120';
const ON_DEEP = '#fbfaf9';

export const DIVISIONS: Record<DivisionSlug, Division> = {
  gospodarsko: {
    slug: 'gospodarsko',
    path: 'gospodarstvo',
    name: { hr: 'Gospodarstvo', en: 'Business', ja: '経済' },
    fullName: { hr: 'Gospodarstvo', en: 'Business', ja: '経済' },
    tagline: {
      hr: 'Povezujemo tvrtke,\ninstitucije i znanstvenike.',
      en: 'Connecting companies,\ninstitutions and researchers.',
      ja: '企業・機関・研究者をつなぐ。',
    },
    intro: {
      hr: 'Posredujemo kontakte između hrvatskih i japanskih tvrtki, pratimo ulaganja i otvaramo vrata onima koji prvi put dolaze na drugo tržište.',
      en: 'We broker contacts between Croatian and Japanese companies, follow investment, and open doors for those entering the other market for the first time.',
      ja: 'クロアチアと日本の企業をつなぎ、投資動向を追い、初めて相手国市場に進出する企業を支援します。',
    },
    mark: 'ring',
    accent: {
      // A deeper step of the logo red, so the two domains differ in weight
      // without introducing a second hue.
      accent: '#8f1611',
      accentAlt: '#b31d16',
      deep: INK_DEEP,
      deepAlt: INK_DEEP_ALT,
      onDeep: ON_DEEP,
      wash: '#fbf3f3',
    },
    sections: ['gospodarska', 'znanstvena'],
  },

  kulturno: {
    slug: 'kulturno',
    path: 'kultura',
    name: { hr: 'Kultura', en: 'Culture', ja: '文化' },
    fullName: { hr: 'Kultura', en: 'Culture', ja: '文化' },
    tagline: {
      hr: 'Izložbe, radionice\ni tisuću ždralova.',
      en: 'Exhibitions, workshops\nand a thousand cranes.',
      ja: '展覧会、教室、そして千羽鶴。',
    },
    intro: {
      hr: 'Više od dvadeset godina izložbi, radionica origamija, koncerata i predavanja — i projekt koji hrvatsku djecu svake godine povezuje s Parkom mira u Hirošimi.',
      en: 'Over twenty years of exhibitions, origami workshops, concerts and lectures — and a project connecting Croatian schoolchildren with the Peace Park in Hiroshima each year.',
      ja: '二十年以上にわたる展覧会、折り紙教室、演奏会、講演会。そして毎年、子どもたちと広島平和記念公園をつなぐ取り組み。',
    },
    mark: 'disc',
    accent: {
      // Sampled from the logo artwork itself.
      accent: '#da251c',
      accentAlt: '#e8493f',
      deep: INK_DEEP,
      deepAlt: INK_DEEP_ALT,
      onDeep: ON_DEEP,
      wash: '#fdf3f3',
    },
    sections: ['kulturno-umjetnicka', 'origami', 'sportska', 'planinarska'],
  },
};

export const DIVISION_SLUGS = Object.keys(DIVISIONS) as DivisionSlug[];

export function isDivisionSlug(value: string): value is DivisionSlug {
  return value in DIVISIONS;
}

export function getDivision(slug: string): Division | null {
  return isDivisionSlug(slug) ? DIVISIONS[slug] : null;
}

/** Resolve a URL segment ("kultura") back to a database key ("kulturno"). */
export function divisionByPath(path: string): Division | null {
  return DIVISION_SLUGS.map((s) => DIVISIONS[s]).find((d) => d.path === path) ?? null;
}

/** Site-wide tokens. Set once, on the root shell. */
export function siteCssVars(): Record<string, string> {
  return {
    '--bg': SITE_THEME.bg,
    '--bg-alt': SITE_THEME.bgAlt,
    '--ink': SITE_THEME.ink,
    '--ink-muted': SITE_THEME.inkMuted,
    '--line': SITE_THEME.line,
    '--font-display': SITE_THEME.fontDisplay,
    '--font-body': SITE_THEME.fontBody,
    '--radius': SITE_THEME.radius,
    '--eyebrow-tracking': SITE_THEME.eyebrowTracking,
    // Shared pages use the logo red.
    '--accent': '#da251c',
    '--accent-alt': '#e8493f',
    '--deep': INK_DEEP,
    '--deep-alt': INK_DEEP_ALT,
    '--on-deep': ON_DEEP,
    '--wash': '#fdf3f3',
  };
}

/** Accent overrides for a domain-coloured region. */
export function accentCssVars(division: Division): Record<string, string> {
  return {
    '--accent': division.accent.accent,
    '--accent-alt': division.accent.accentAlt,
    '--deep': division.accent.deep,
    '--deep-alt': division.accent.deepAlt,
    '--on-deep': division.accent.onDeep,
    '--wash': division.accent.wash,
  };
}
