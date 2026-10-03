'use client';

import type { CSSProperties, ReactNode } from 'react';
import { getBlockSchema } from '@/blocks/schemas';
import type { BlockInstance, Field, I18nText } from '@/blocks/types';
import { DIVISIONS, isDivisionSlug } from '@/config/divisions';
import { renderMarkdown } from '@/lib/markdown';
import { pick, type Locale } from '@/lib/i18n';
import type { MediaOption } from './FieldInput';

/**
 * Live sketch of a page, beside the block editor.
 *
 * ── Why a sketch and not the real thing ─────────────────────────────────────────
 * The site's own renderer (`@/blocks/render`) opens with `import 'server-only'`,
 * because it queries the database for the dynamic blocks — the latest news, the
 * section list, the bulletins. It cannot run in the browser, and a page being
 * written has not been saved yet, so there is nothing to render on the server
 * either. Copying the renderer into a client-safe twin would mean a second
 * thousand-line file drifting away from the first one the day either is touched.
 *
 * So this draws the page from the BLOCK SCHEMAS instead, which are pure data and
 * already shared with the editor. Every block comes out in the right order, with
 * its real text, image, items and background tone — the arrangement is honest,
 * the typography is approximate. The header says so, so nobody reads a small
 * difference as a bug.
 *
 * Driving it from the schema rather than from a switch on block type also means a
 * block added to schemas.ts tomorrow previews by itself.
 */

const SITE_VARS: CSSProperties = {
  ['--bg' as string]: '#fbfaf9',
  ['--bg-alt' as string]: '#ffffff',
  ['--ink' as string]: '#141111',
  ['--ink-muted' as string]: '#7a7270',
  ['--line' as string]: '#ece7e5',
  ['--accent' as string]: '#da251c',
  ['--accent-alt' as string]: '#e8493f',
  ['--wash' as string]: '#fdf3f3',
  ['--deep' as string]: '#141111',
  ['--on-deep' as string]: '#fbfaf9',
};

const isI18nField = (f: Field) =>
  f.kind === 'i18nText' || f.kind === 'i18nTextarea' || f.kind === 'i18nMarkdown';

const asI18n = (v: unknown): I18nText | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as I18nText) : null;

const plain = (v: unknown): string => (typeof v === 'string' ? v : '');

/**
 * Fields that have Croatian text but nothing in the language being previewed.
 *
 * Shown because the site falls back to Croatian silently (see `pick`), so a half
 * translated page looks finished in the editor and comes out bilingual to the
 * reader. Counting them here is the only place that gap is visible while writing.
 */
function untranslated(data: Record<string, unknown>, fields: Field[], locale: Locale): number {
  if (locale === 'hr') return 0;
  let n = 0;
  for (const f of fields) {
    if (isI18nField(f)) {
      const v = asI18n(data?.[f.name]);
      if (v && (v.hr ?? '').trim() && !(v[locale] ?? '').trim()) n++;
    }
    if (f.kind === 'repeater') {
      for (const row of (data?.[f.name] as Record<string, unknown>[]) ?? []) {
        n += untranslated(row ?? {}, f.fields, locale);
      }
    }
  }
  return n;
}

function Band({ tone, children }: { tone: string; children: ReactNode }) {
  const cls =
    tone === 'deep'
      ? 'bg-[var(--deep)] text-[var(--on-deep)]'
      : tone === 'alt'
        ? 'bg-[var(--bg-alt)]'
        : 'bg-[var(--bg)]';
  return <div className={`border-b border-[var(--line)] px-6 py-7 ${cls}`}>{children}</div>;
}

function BlockSketch({
  block,
  locale,
  media,
}: {
  block: BlockInstance;
  locale: Locale;
  media: MediaOption[];
}) {
  const schema = getBlockSchema(block.type);
  const data = block.data ?? {};

  if (!schema) {
    return (
      <Band tone="plain">
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
          Nepoznat blok „{block.type}” — neće se prikazati na stranici.
        </p>
      </Band>
    );
  }

  const tone = plain(data.tone) || 'plain';
  const gaps = untranslated(data, schema.fields, locale);
  const muted = tone === 'deep' ? 'opacity-70' : 'text-[var(--ink-muted)]';

  const parts: ReactNode[] = [];
  for (const f of schema.fields) {
    const value = data[f.name];

    if (isI18nField(f)) {
      const text = pick(asI18n(value), locale);
      if (!text.trim()) continue;

      if (f.name === 'eyebrow') {
        parts.push(
          <p key={f.name} className="text-[0.6rem] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">
            {text}
          </p>,
        );
      } else if (f.name === 'heading' || f.name === 'quote') {
        parts.push(
          <p key={f.name} className="whitespace-pre-line text-xl font-extrabold leading-[1.15] tracking-[-0.02em]">
            {text}
          </p>,
        );
      } else if (f.kind === 'i18nMarkdown') {
        parts.push(
          <div
            key={f.name}
            className={`prose-hjkgd text-[0.82rem] ${muted}`}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }}
          />,
        );
      } else if (f.name === 'ctaLabel') {
        parts.push(
          <span
            key={f.name}
            className="inline-block rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-white"
          >
            {text}
          </span>,
        );
      } else {
        parts.push(
          <p key={f.name} className={`text-[0.82rem] leading-relaxed ${muted}`}>
            {text}
          </p>,
        );
      }
      continue;
    }

    if (f.kind === 'media') {
      const img = media.find((m) => m.id === Number(value) && m.isImage);
      if (img) {
        parts.push(
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={f.name}
            src={img.url}
            alt=""
            className="h-28 w-full rounded-lg object-cover"
          />,
        );
      }
      continue;
    }

    if (f.kind === 'repeater') {
      const rows = (value as Record<string, unknown>[]) ?? [];
      if (!rows.length) continue;
      parts.push(
        <ul key={f.name} className="space-y-1.5">
          {rows.map((row, i) => {
            // The first text-bearing field is the row's name in every repeater we have.
            const labelField = f.fields.find((sub) => isI18nField(sub));
            const label = labelField ? pick(asI18n(row?.[labelField.name]), locale) : '';
            return (
              <li key={i} className={`flex gap-2 text-[0.78rem] ${muted}`}>
                <span className="text-[var(--accent)]">•</span>
                <span className="truncate">{label || `${f.itemLabel} ${i + 1}`}</span>
              </li>
            );
          })}
        </ul>,
      );
      continue;
    }
  }

  return (
    <Band tone={tone}>
      <div className="mb-2.5 flex items-center gap-2">
        <span
          className={`rounded px-1.5 py-0.5 text-[0.6rem] font-bold ${
            tone === 'deep' ? 'bg-white/15' : 'bg-[var(--wash)] text-[var(--accent)]'
          }`}
        >
          {schema.label}
        </span>
        {schema.dynamic ? (
          <span className={`text-[0.6rem] ${muted}`}>popunjava se sam iz baze</span>
        ) : null}
        {gaps ? (
          <span className="ml-auto rounded bg-amber-100 px-1.5 py-0.5 text-[0.6rem] font-bold text-amber-800">
            {gaps} bez prijevoda
          </span>
        ) : null}
      </div>

      {parts.length ? (
        <div className="space-y-2.5">{parts}</div>
      ) : (
        <p className={`text-[0.78rem] italic ${muted}`}>
          {schema.dynamic ? 'Sadržaj se dohvaća pri otvaranju stranice.' : 'Blok je još prazan.'}
        </p>
      )}
    </Band>
  );
}

export function PagePreview({
  title,
  slug,
  division,
  status,
  blocks,
  locale,
  media,
}: {
  title: I18nText;
  slug: string;
  division: string;
  status: string;
  blocks: BlockInstance[];
  locale: Locale;
  media: MediaOption[];
}) {
  // The address the page will answer on, built the same way the router resolves it:
  // a division page sits under the division's own path, and `index` is that path's root.
  const divisionPath = isDivisionSlug(division) ? DIVISIONS[division].path : '';
  const cleanSlug = slug.trim() || '…';
  const path = [locale, divisionPath, cleanSlug === 'index' ? '' : cleanSlug]
    .filter(Boolean)
    .join('/');

  const gaps = blocks.reduce((n, b) => {
    const schema = getBlockSchema(b.type);
    return n + (schema ? untranslated(b.data ?? {}, schema.fields, locale) : 0);
  }, 0);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--bg-alt)] px-4 py-2.5">
        <span className="text-xs font-bold text-[var(--ink-muted)]">
          Skica rasporeda · {locale.toUpperCase()}
        </span>
        <span className="flex items-center gap-2 text-[0.7rem] text-[var(--ink-muted)]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              status === 'published' ? 'bg-green-500' : 'bg-amber-400'
            }`}
          />
          {status === 'published' ? 'Objavljeno' : 'Skica'}
        </span>
      </div>

      <div className="border-b border-[var(--line)] px-4 py-2">
        <p className="truncate font-mono text-[0.7rem] text-[var(--ink-muted)]">/{path}</p>
        <p className="mt-0.5 truncate text-sm font-bold">
          {pick(title, locale) || <span className="text-[var(--ink-muted)]">Naslov stranice…</span>}
        </p>
      </div>

      {gaps ? (
        <p className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-[0.7rem] text-amber-900">
          {gaps} polja nema prijevod na ovaj jezik — posjetitelju će se prikazati hrvatski.
        </p>
      ) : null}

      <div style={SITE_VARS} className="max-h-[72vh] overflow-y-auto bg-[var(--bg)]">
        {blocks.length ? (
          blocks.map((b) => (
            <BlockSketch key={b.id} block={b} locale={locale} media={media} />
          ))
        ) : (
          <p className="p-10 text-center text-sm text-[var(--ink-muted)]">
            Dodajte blok i stranica će se početi slagati ovdje.
          </p>
        )}
      </div>

      <p className="border-t border-[var(--line)] px-4 py-2 text-[0.68rem] leading-snug text-[var(--ink-muted)]">
        Raspored i sadržaj su točni; tipografija i razmaci su približni. Pravi izgled vidi se
        nakon spremanja, na samoj stranici.
      </p>
    </div>
  );
}
