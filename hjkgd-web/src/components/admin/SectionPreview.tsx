'use client';

import type { CSSProperties } from 'react';
import type { I18nText } from '@/blocks/types';
import { DIVISIONS, isDivisionSlug } from '@/config/divisions';
import { renderMarkdown } from '@/lib/markdown';
import { pick, type Locale } from '@/lib/i18n';

/**
 * Pregled sekcije uz uređivač.
 *
 * Javna stranica sekcije je obična: nadnaslov s imenom odjela, naziv, redak s
 * voditeljem i opis u Markdownu. Nema dinamičnih dijelova koji bi trebali bazu,
 * pa se ovdje crta istim redoslijedom i istim `renderMarkdown` i `.prose-hjkgd`
 * stilovima kao i na stranici — za razliku od pregleda stranice, ovo nije skica
 * nego vjerna slika.
 */

function vars(division: string): CSSProperties {
  const accent = isDivisionSlug(division)
    ? DIVISIONS[division].accent.accent
    : '#da251c';
  return {
    ['--bg' as string]: '#fbfaf9',
    ['--bg-alt' as string]: '#ffffff',
    ['--ink' as string]: '#141111',
    ['--ink-muted' as string]: '#7a7270',
    ['--line' as string]: '#ece7e5',
    ['--accent' as string]: accent,
    ['--wash' as string]: '#fdf3f3',
  };
}

export function SectionPreview({
  name,
  lead,
  leadRole,
  body,
  division,
  slug,
  status,
  locale,
}: {
  name: I18nText;
  lead: string;
  leadRole: I18nText;
  body: I18nText;
  division: string;
  slug: string;
  status: string;
  locale: Locale;
}) {
  const heading = pick(name, locale);
  const role = pick(leadRole, locale);
  const text = pick(body, locale);
  const divisionName = isDivisionSlug(division)
    ? pick(DIVISIONS[division].name, locale)
    : 'Sekcija';

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--bg-alt)] px-4 py-2.5">
        <span className="text-xs font-bold text-[var(--ink-muted)]">
          Pregled · {locale.toUpperCase()}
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

      <div style={vars(division)} className="bg-[var(--bg)]">
        {slug ? (
          <p className="border-b border-[var(--line)] px-7 py-2 font-mono text-[0.7rem] text-[var(--ink-muted)]">
            /{locale}/sekcije/{slug}
          </p>
        ) : null}

        <div className="max-h-[70vh] overflow-y-auto px-7 py-8">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">
            {divisionName}
          </p>

          <h1
            className="mt-3 text-[1.85rem] font-extrabold leading-[1.12] tracking-[-0.03em] text-[var(--ink)]"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {heading || <span className="text-[var(--ink-muted)]">Naziv sekcije…</span>}
          </h1>

          {lead ? (
            <p className="mt-5 text-[var(--ink-muted)]">
              <span className="font-bold text-[var(--accent)]">{lead}</span>
              {role ? <> · {role}</> : null}
            </p>
          ) : null}

          {text.trim() ? (
            <div
              className="prose-hjkgd mt-7"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }}
            />
          ) : (
            <p className="mt-7 rounded-lg border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--ink-muted)]">
              Opis sekcije pojavit će se ovdje dok pišete.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
