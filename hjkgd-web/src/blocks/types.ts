import type { Locale } from '@/lib/i18n';

/**
 * Field schema for the admin's generic form generator.
 *
 * A block declares its fields here once; the admin UI builds the editing form
 * from that declaration, so no block needs a bespoke editor screen.
 */

export type I18nText = Partial<Record<Locale, string>>;

export type Field =
  | { kind: 'text'; name: string; label: string; help?: string; placeholder?: string }
  | { kind: 'i18nText'; name: string; label: string; help?: string }
  | { kind: 'i18nTextarea'; name: string; label: string; rows?: number; help?: string }
  | { kind: 'i18nMarkdown'; name: string; label: string; rows?: number; help?: string }
  | { kind: 'number'; name: string; label: string; min?: number; max?: number; help?: string }
  | { kind: 'boolean'; name: string; label: string; help?: string }
  | { kind: 'media'; name: string; label: string; help?: string }
  /**
   * Odrediste linka. U uredivacu je padajuci popis postojecih stranica,
   * sekcija i objava, uz mogucnost rucnog upisa adrese. Sprema se kao obican
   * tekst, pa se stare vrijednosti i vanjske adrese i dalje citaju.
   */
  | { kind: 'link'; name: string; label: string; help?: string }
  | {
      kind: 'select';
      name: string;
      label: string;
      options: { value: string; label: string }[];
      help?: string;
    }
  | {
      kind: 'repeater';
      name: string;
      label: string;
      /** Label shown on each row; supports no interpolation, just a noun. */
      itemLabel: string;
      fields: Field[];
      help?: string;
    };

/** A block instance as stored in `pages.blocks`. */
export interface BlockInstance {
  /** Stable id so the admin can reorder without React key churn. */
  id: string;
  type: string;
  /** Field values, shape determined by the block's schema. */
  data: Record<string, unknown>;
}

/** Context handed to every block renderer. */
export interface BlockContext {
  locale: Locale;
  divisionSlug: string;
  /** Resolved base path for links inside this division, e.g. "/kulturno". */
  base: string;
}

export interface BlockDefinition {
  type: string;
  /** Shown in the admin's "add block" menu. */
  label: string;
  /** One-line description for the admin menu. */
  description: string;
  /** Grouping in the add-block menu. */
  group: 'Naslov' | 'Tekst' | 'Mreže' | 'Dinamično' | 'Mediji';
  fields: Field[];
  /** Values a freshly inserted block starts with. */
  defaults: Record<string, unknown>;
  /**
   * Dynamic blocks read from the database at render time (latest news, the
   * section list, publications). They receive no extra props beyond context;
   * the renderer queries what it needs.
   */
  dynamic?: boolean;
}

export function newBlockId(): string {
  return Math.random().toString(36).slice(2, 10);
}
