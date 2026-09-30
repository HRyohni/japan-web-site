'use client';

import type { CSSProperties } from 'react';
import type { I18nText } from '@/blocks/types';
import { renderMarkdown } from '@/lib/markdown';
import { pick, formatDate, type Locale } from '@/lib/i18n';
import type { MediaOption } from './FieldInput';

/**
 * Live preview of a post, shown beside the editor.
 *
 * It reuses the real `renderMarkdown` and the site's `.prose-hjkgd` styles, so
 * what appears here is what the article page will render. The admin shell
 * repaints the theme variables, so the site palette is restored locally.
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
};

export function PostPreview({
  title,
  excerpt,
  body,
  locale,
  publishedAt,
  coverId,
  media,
  divisionLabel,
  status,
}: {
  title: I18nText;
  excerpt: I18nText;
  body: I18nText;
  locale: Locale;
  publishedAt: string;
  coverId: number;
  media: MediaOption[];
  divisionLabel: string;
  status: string;
}) {
  const cover = media.find((m) => m.id === coverId && m.isImage);
  const heading = pick(title, locale);
  const lead = pick(excerpt, locale);
  const text = pick(body, locale);

  const dateLabel = publishedAt
    ? formatDate(new Date(`${publishedAt}T12:00:00Z`).toISOString(), locale)
    : '';

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
      {/* Chrome, so it reads as a preview rather than part of the form */}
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

      <div style={SITE_VARS} className="bg-[var(--bg)]">
        <div className="max-h-[70vh] overflow-y-auto px-7 py-8">
          <p className="text-[0.68rem] font-bold uppercase tracking-[0.3em] text-[var(--accent)]">
            {dateLabel}
            {divisionLabel ? (
              <span className="ml-3 font-medium tracking-normal text-[var(--ink-muted)]">
                {divisionLabel}
              </span>
            ) : null}
          </p>

          <h1
            className="mt-3 text-[1.85rem] font-extrabold leading-[1.12] tracking-[-0.03em] text-[var(--ink)]"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {heading || (
              <span className="text-[var(--ink-muted)]">Naslov objave…</span>
            )}
          </h1>

          {lead ? (
            <p className="mt-4 text-[1.02rem] leading-relaxed text-[var(--ink-muted)]">{lead}</p>
          ) : null}

          {cover ? (
            <div className="mt-6 overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover.url} alt="" className="w-full object-cover" />
            </div>
          ) : null}

          {text.trim() ? (
            <div
              className="prose-hjkgd mt-7"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }}
            />
          ) : (
            <p className="mt-7 rounded-lg border border-dashed border-[var(--line)] p-5 text-center text-sm text-[var(--ink-muted)]">
              Tekst objave pojavit će se ovdje dok pišete.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
