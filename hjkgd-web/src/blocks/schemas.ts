import type { BlockDefinition, Field } from './types';

/**
 * Block schemas - pure data, no JSX, so the admin (a client component) can
 * import them without dragging server rendering code into the browser bundle.
 * Renderers live in ./render.tsx and are keyed by the same `type`.
 */

const alignField: Field = {
  kind: 'select',
  name: 'align',
  label: 'Poravnanje',
  options: [
    { value: 'left', label: 'Lijevo' },
    { value: 'center', label: 'Sredina' },
  ],
};

const toneField: Field = {
  kind: 'select',
  name: 'tone',
  label: 'Ton pozadine',
  options: [
    { value: 'plain', label: 'Osnovna' },
    { value: 'alt', label: 'Blago siva' },
    { value: 'deep', label: 'Tamna (brend boja)' },
  ],
};

export const BLOCK_SCHEMAS: BlockDefinition[] = [
  /* ---------------- headers ------------------------------------------- */
  {
    type: 'hero',
    label: 'Hero',
    description: 'Veliki naslov s motivom odjela. Obično prvi blok na naslovnici.',
    group: 'Naslov',
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov (mala slova)' },
      {
        kind: 'i18nTextarea',
        name: 'heading',
        label: 'Naslov',
        rows: 3,
        help: 'Novi red u polju = novi red na stranici.',
      },
      { kind: 'i18nTextarea', name: 'lead', label: 'Uvodni tekst', rows: 3 },
      { kind: 'media', name: 'image', label: 'Slika' },
      { kind: 'i18nText', name: 'ctaLabel', label: 'Tekst na gumbu' },
      { kind: 'text', name: 'ctaHref', label: 'Link gumba', placeholder: '/kulturno/vijesti' },
      { kind: 'boolean', name: 'showScroll', label: 'Prikaži "listaj dalje"' },
    ],
    defaults: { showScroll: true },
  },
  {
    type: 'pageHeader',
    label: 'Naslov stranice',
    description: 'Manji naslov za podstranice.',
    group: 'Naslov',
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      { kind: 'i18nTextarea', name: 'lead', label: 'Uvodni tekst', rows: 3 },
    ],
    defaults: {},
  },

  /* ---------------- text ---------------------------------------------- */
  {
    type: 'intro',
    label: 'Uvod (dvostupčano)',
    description: 'Nadnaslov lijevo, tekst desno, gumb ispod. Kao "ABOUT US".',
    group: 'Tekst',
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nMarkdown', name: 'body', label: 'Tekst', rows: 8 },
      { kind: 'i18nText', name: 'ctaLabel', label: 'Tekst na gumbu' },
      { kind: 'text', name: 'ctaHref', label: 'Link gumba' },
      toneField,
    ],
    defaults: { tone: 'plain' },
  },
  {
    type: 'richText',
    label: 'Tekst (Markdown)',
    description: 'Slobodan tekst s naslovima, listama i linkovima.',
    group: 'Tekst',
    fields: [
      { kind: 'i18nText', name: 'heading', label: 'Naslov (neobavezno)' },
      { kind: 'i18nMarkdown', name: 'body', label: 'Tekst', rows: 18 },
      {
        kind: 'select',
        name: 'width',
        label: 'Širina',
        options: [
          { value: 'prose', label: 'Uska (za čitanje)' },
          { value: 'wide', label: 'Široka' },
        ],
      },
      toneField,
    ],
    defaults: { width: 'prose', tone: 'plain' },
  },
  {
    type: 'quote',
    label: 'Citat',
    description: 'Istaknuti citat s potpisom.',
    group: 'Tekst',
    fields: [
      { kind: 'i18nTextarea', name: 'quote', label: 'Citat', rows: 5 },
      { kind: 'i18nText', name: 'attribution', label: 'Potpis' },
      toneField,
    ],
    defaults: { tone: 'alt' },
  },

  /* ---------------- grids --------------------------------------------- */
  {
    type: 'cardGrid',
    label: 'Kartice',
    description: 'Mreža kartica s naslovom, tekstom i linkom.',
    group: 'Mreže',
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      {
        kind: 'number',
        name: 'columns',
        label: 'Stupaca',
        min: 2,
        max: 4,
      },
      {
        kind: 'repeater',
        name: 'items',
        label: 'Kartice',
        itemLabel: 'Kartica',
        fields: [
          { kind: 'i18nText', name: 'title', label: 'Naslov' },
          { kind: 'i18nTextarea', name: 'text', label: 'Tekst', rows: 4 },
          { kind: 'media', name: 'image', label: 'Slika' },
          { kind: 'text', name: 'href', label: 'Link' },
          {
            kind: 'i18nText',
            name: 'meta',
            label: 'Sitni tekst iznad naslova',
            help: 'Npr. uloga u društvu ili godina. Prikazuje se crveno, iznad naslova kartice.',
          },
        ],
      },
      toneField,
    ],
    defaults: { columns: 3, items: [], tone: 'plain' },
  },
  {
    type: 'statBand',
    label: 'Brojevi',
    description: 'Red istaknutih brojeva s opisom.',
    group: 'Mreže',
    fields: [
      {
        kind: 'repeater',
        name: 'items',
        label: 'Brojevi',
        itemLabel: 'Broj',
        fields: [
          { kind: 'text', name: 'value', label: 'Broj / vrijednost' },
          { kind: 'i18nText', name: 'label', label: 'Opis' },
        ],
      },
      toneField,
    ],
    defaults: { items: [], tone: 'deep' },
  },
  {
    type: 'timeline',
    label: 'Kronologija',
    description: 'Godina + događaj, jedno ispod drugog.',
    group: 'Mreže',
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      {
        kind: 'repeater',
        name: 'items',
        label: 'Događaji',
        itemLabel: 'Događaj',
        fields: [
          { kind: 'text', name: 'date', label: 'Godina ili datum' },
          { kind: 'i18nText', name: 'title', label: 'Naslov' },
          { kind: 'i18nTextarea', name: 'text', label: 'Opis', rows: 4 },
        ],
      },
      toneField,
    ],
    defaults: { items: [], tone: 'plain' },
  },
  {
    type: 'featureBand',
    label: 'Istaknuta traka',
    description: 'Puna širina, brend boja, slika sa strane i gumb.',
    group: 'Mreže',
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      { kind: 'i18nTextarea', name: 'body', label: 'Tekst', rows: 6 },
      { kind: 'media', name: 'image', label: 'Slika' },
      { kind: 'i18nText', name: 'ctaLabel', label: 'Tekst na gumbu' },
      { kind: 'text', name: 'ctaHref', label: 'Link gumba' },
      {
        kind: 'select',
        name: 'imageSide',
        label: 'Slika na strani',
        options: [
          { value: 'right', label: 'Desno' },
          { value: 'left', label: 'Lijevo' },
        ],
      },
    ],
    defaults: { imageSide: 'right' },
  },
  {
    type: 'domainBand',
    label: 'Pojas odjela',
    description:
      'Veliki, jasno označen dio naslovnice za jedan odjel (kultura ili gospodarstvo), u njegovoj boji.',
    group: 'Mreže',
    fields: [
      {
        kind: 'select',
        name: 'division',
        label: 'Koji odjel',
        options: [
          { value: 'gospodarsko', label: 'Gospodarstvo' },
          { value: 'kulturno', label: 'Kultura' },
        ],
      },
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nTextarea', name: 'heading', label: 'Naslov', rows: 2 },
      { kind: 'i18nTextarea', name: 'body', label: 'Tekst', rows: 5 },
      { kind: 'media', name: 'image', label: 'Slika' },
      { kind: 'i18nText', name: 'ctaLabel', label: 'Tekst na gumbu' },
      { kind: 'text', name: 'ctaHref', label: 'Link gumba' },
      {
        kind: 'repeater',
        name: 'items',
        label: 'Istaknute stavke',
        itemLabel: 'Stavka',
        fields: [
          { kind: 'i18nText', name: 'title', label: 'Naslov' },
          { kind: 'i18nTextarea', name: 'text', label: 'Opis', rows: 2 },
          { kind: 'text', name: 'href', label: 'Link' },
        ],
      },
      {
        kind: 'select',
        name: 'imageSide',
        label: 'Slika na strani',
        options: [
          { value: 'right', label: 'Desno' },
          { value: 'left', label: 'Lijevo' },
        ],
      },
    ],
    defaults: { division: 'kulturno', imageSide: 'right', items: [] },
  },
  {
    type: 'cta',
    label: 'Poziv na akciju',
    description: 'Kratka traka s naslovom i gumbom.',
    group: 'Mreže',
    fields: [
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      { kind: 'i18nTextarea', name: 'text', label: 'Tekst', rows: 3 },
      { kind: 'i18nText', name: 'ctaLabel', label: 'Tekst na gumbu' },
      { kind: 'text', name: 'ctaHref', label: 'Link gumba' },
      toneField,
    ],
    defaults: { tone: 'deep' },
  },
  {
    type: 'contactBlock',
    label: 'Kontakt podaci',
    description: 'Adresa, telefon, e-mail - u karticama.',
    group: 'Mreže',
    fields: [
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      {
        kind: 'repeater',
        name: 'items',
        label: 'Kontakti',
        itemLabel: 'Kontakt',
        fields: [
          { kind: 'i18nText', name: 'title', label: 'Naziv' },
          { kind: 'text', name: 'address', label: 'Adresa' },
          { kind: 'text', name: 'phone', label: 'Telefon' },
          { kind: 'text', name: 'fax', label: 'Faks' },
          { kind: 'text', name: 'email', label: 'E-mail' },
          { kind: 'text', name: 'url', label: 'Web' },
        ],
      },
      toneField,
    ],
    defaults: { items: [], tone: 'plain' },
  },

  /* ---------------- media --------------------------------------------- */
  {
    type: 'gallery',
    label: 'Galerija',
    description: 'Mreža slika iz medijateke.',
    group: 'Mediji',
    fields: [
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      { kind: 'number', name: 'columns', label: 'Stupaca', min: 2, max: 5 },
      {
        kind: 'repeater',
        name: 'items',
        label: 'Slike',
        itemLabel: 'Slika',
        fields: [
          { kind: 'media', name: 'image', label: 'Slika' },
          { kind: 'i18nText', name: 'caption', label: 'Opis' },
        ],
      },
      toneField,
    ],
    defaults: { columns: 3, items: [], tone: 'plain' },
  },
  {
    type: 'beforeAfter',
    label: 'Prije / poslije',
    description:
      'Dvije slike i klizač koji se povlači mišem — usporedba starog i novog stanja.',
    group: 'Mediji',
    fields: [
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      { kind: 'i18nTextarea', name: 'body', label: 'Opis', rows: 3 },
      { kind: 'media', name: 'before', label: 'Slika PRIJE' },
      { kind: 'media', name: 'after', label: 'Slika POSLIJE' },
      { kind: 'i18nText', name: 'beforeLabel', label: 'Oznaka za „prije”' },
      { kind: 'i18nText', name: 'afterLabel', label: 'Oznaka za „poslije”' },
      {
        kind: 'select',
        name: 'ratio',
        label: 'Omjer slike',
        options: [
          { value: '16 / 10', label: 'Široko (16:10)' },
          { value: '4 / 3', label: 'Klasično (4:3)' },
          { value: '1 / 1', label: 'Kvadrat (1:1)' },
          { value: '21 / 9', label: 'Panorama (21:9)' },
        ],
      },
      toneField,
    ],
    defaults: {
      ratio: '16 / 10',
      tone: 'plain',
      beforeLabel: { hr: 'Prije' },
      afterLabel: { hr: 'Poslije' },
    },
  },
  {
    type: 'imageText',
    label: 'Slika + tekst',
    description: 'Dva stupca: slika i tekst.',
    group: 'Mediji',
    fields: [
      { kind: 'media', name: 'image', label: 'Slika' },
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      { kind: 'i18nMarkdown', name: 'body', label: 'Tekst', rows: 10 },
      {
        kind: 'select',
        name: 'imageSide',
        label: 'Slika na strani',
        options: [
          { value: 'left', label: 'Lijevo' },
          { value: 'right', label: 'Desno' },
        ],
      },
      toneField,
    ],
    defaults: { imageSide: 'left', tone: 'plain' },
  },
  {
    type: 'fileList',
    label: 'Popis dokumenata',
    description: 'Linkovi na PDF-ove i druge datoteke.',
    group: 'Mediji',
    fields: [
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      {
        kind: 'repeater',
        name: 'items',
        label: 'Dokumenti',
        itemLabel: 'Dokument',
        fields: [
          { kind: 'i18nText', name: 'title', label: 'Naziv' },
          { kind: 'text', name: 'href', label: 'Link / putanja' },
          { kind: 'i18nText', name: 'meta', label: 'Sitni tekst' },
        ],
      },
      toneField,
    ],
    defaults: { items: [], tone: 'plain' },
  },

  /* ---------------- dynamic ------------------------------------------- */
  {
    type: 'newsList',
    label: 'Vijesti (automatski)',
    description: 'Dovlači najnovije objave iz CMS-a. Ne treba ručno uređivati.',
    group: 'Dinamično',
    dynamic: true,
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      { kind: 'number', name: 'limit', label: 'Koliko objava', min: 1, max: 24 },
      {
        kind: 'select',
        name: 'scope',
        label: 'Iz kojeg odjela',
        options: [
          { value: 'division', label: 'Samo ovaj odjel' },
          { value: 'all', label: 'Svi odjeli' },
        ],
      },
      {
        kind: 'select',
        name: 'layout',
        label: 'Izgled',
        options: [
          { value: 'cards', label: 'Kartice' },
          { value: 'rows', label: 'Popis s datumom' },
        ],
      },
      { kind: 'boolean', name: 'showAllLink', label: 'Prikaži "sve vijesti"' },
      toneField,
    ],
    defaults: {
      limit: 3,
      scope: 'division',
      layout: 'cards',
      showAllLink: true,
      tone: 'plain',
    },
  },
  {
    type: 'sectionList',
    label: 'Sekcije (automatski)',
    description: 'Dovlači sekcije odjela (Origami, Znanstvena, ...).',
    group: 'Dinamično',
    dynamic: true,
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      {
        kind: 'select',
        name: 'scope',
        label: 'Iz kojeg odjela',
        options: [
          { value: 'division', label: 'Samo ovaj odjel' },
          { value: 'all', label: 'Sve sekcije' },
        ],
      },
      toneField,
    ],
    defaults: { scope: 'division', tone: 'alt' },
  },
  {
    type: 'publicationList',
    label: 'Bilteni (automatski)',
    description: 'Dovlači godišnje biltene iz CMS-a.',
    group: 'Dinamično',
    dynamic: true,
    fields: [
      { kind: 'i18nText', name: 'eyebrow', label: 'Nadnaslov' },
      { kind: 'i18nText', name: 'heading', label: 'Naslov' },
      { kind: 'number', name: 'limit', label: 'Koliko (0 = svi)', min: 0, max: 60 },
      toneField,
    ],
    defaults: { limit: 0, tone: 'plain' },
  },
];

export const BLOCK_MAP: Record<string, BlockDefinition> = Object.fromEntries(
  BLOCK_SCHEMAS.map((b) => [b.type, b]),
);

export function getBlockSchema(type: string): BlockDefinition | undefined {
  return BLOCK_MAP[type];
}

export const BLOCK_GROUPS = ['Naslov', 'Tekst', 'Mreže', 'Mediji', 'Dinamično'] as const;
