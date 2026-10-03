'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LOCALES, type Locale } from '@/lib/i18n';
import type { I18nText } from '@/blocks/types';
import {
  FieldInput,
  MediaLibraryProvider,
  useMediaList,
  type MediaOption,
} from './FieldInput';
import { PostPreview } from './PostPreview';
import { savePostAction, deletePostAction } from '@/app/admin/actions';

export interface PostFormValues {
  id: number;
  slug: string;
  division: string;
  category: string;
  status: string;
  publishedAt: string;
  coverId: number;
  title: I18nText;
  excerpt: I18nText;
  body: I18nText;
  tags: string;
  sourceUrl: string;
}

const CATEGORIES = [
  { value: 'vijesti', label: 'Vijest' },
  { value: 'dogadanje', label: 'Događanje' },
  { value: 'projekt', label: 'Projekt' },
  { value: 'arhiva', label: 'Arhiva' },
];

export function PostForm(props: {
  initial: PostFormValues;
  media: MediaOption[];
  divisions: { slug: string; name: string }[];
}) {
  // The provider must sit above the form so the preview sees uploads too.
  return (
    <MediaLibraryProvider initial={props.media}>
      <PostFormInner {...props} />
    </MediaLibraryProvider>
  );
}

function PostFormInner({
  initial,
  media: fallbackMedia,
  divisions,
}: {
  initial: PostFormValues;
  media: MediaOption[];
  divisions: { slug: string; name: string }[];
}) {
  const media = useMediaList(fallbackMedia);

  const [locale, setLocale] = useState<Locale>('hr');
  const [title, setTitle] = useState<I18nText>(initial.title);
  const [excerpt, setExcerpt] = useState<I18nText>(initial.excerpt);
  const [body, setBody] = useState<I18nText>(initial.body);
  const [coverId, setCoverId] = useState<number>(initial.coverId);

  // Controlled so the preview reflects them as they change.
  const [status, setStatus] = useState(initial.status);
  const [division, setDivision] = useState(initial.division);
  const [publishedAt, setPublishedAt] = useState(initial.publishedAt);

  const divisionLabel =
    division === 'both'
      ? 'Oba društva'
      : (divisions.find((d) => d.slug === division)?.name ?? '');

  return (
    <form action={savePostAction} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,470px)]">
      <input type="hidden" name="id" value={initial.id} />
      {LOCALES.map((l) => (
        <input key={`t-${l}`} type="hidden" name={`title.${l}`} value={title[l] ?? ''} />
      ))}
      {LOCALES.map((l) => (
        <input key={`e-${l}`} type="hidden" name={`excerpt.${l}`} value={excerpt[l] ?? ''} />
      ))}
      {LOCALES.map((l) => (
        <input key={`b-${l}`} type="hidden" name={`body.${l}`} value={body[l] ?? ''} />
      ))}
      <input type="hidden" name="coverId" value={coverId || 0} />
      <input type="hidden" name="sourceUrl" value={initial.sourceUrl} />

      {/* ---------- left: the editor ---------- */}
      <div className="min-w-0 space-y-5">
        <div className="space-y-5 rounded-2xl border border-[var(--line)] bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-extrabold">Sadržaj</p>
            <div className="flex overflow-hidden rounded-full border border-[var(--line)]">
              {LOCALES.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLocale(l)}
                  className={`px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    l === locale
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-white text-[var(--ink-muted)] hover:bg-[var(--bg)]'
                  }`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <FieldInput
            field={{ kind: 'i18nText', name: 'title', label: 'Naslov' }}
            value={title}
            onChange={(v) => setTitle(v as I18nText)}
            locale={locale}
            media={media}
          />

          <FieldInput
            field={{
              kind: 'i18nTextarea',
              name: 'excerpt',
              label: 'Sažetak',
              rows: 3,
              help: 'Prikazuje se u popisu vijesti i kao opis za tražilice.',
            }}
            value={excerpt}
            onChange={(v) => setExcerpt(v as I18nText)}
            locale={locale}
            media={media}
          />

          <FieldInput
            field={{ kind: 'i18nMarkdown', name: 'body', label: 'Tekst objave', rows: 18 }}
            value={body}
            onChange={(v) => setBody(v as I18nText)}
            locale={locale}
            media={media}
          />
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-white p-6">
          <p className="mb-5 text-sm font-extrabold">Naslovna slika</p>
          <FieldInput
            field={{ kind: 'media', name: 'cover', label: 'Slika' }}
            value={coverId}
            onChange={(v) => setCoverId(Number(v) || 0)}
            locale={locale}
            media={media}
          />
        </div>

        <div className="grid gap-5 rounded-2xl border border-[var(--line)] bg-white p-6 sm:grid-cols-2">
          <p className="text-sm font-extrabold sm:col-span-2">Postavke</p>

          <div>
            <label className="field-label mb-1.5 block" htmlFor="status">Status</label>
            <select id="status" name="status" value={status}
              onChange={(e) => setStatus(e.target.value)} className="input">
              <option value="draft">Skica</option>
              <option value="published">Objavljeno</option>
            </select>
          </div>

          <div>
            <label className="field-label mb-1.5 block" htmlFor="division">Društvo</label>
            <select id="division" name="division" value={division}
              onChange={(e) => setDivision(e.target.value)} className="input">
              {divisions
                .filter((d) => d.slug !== 'site')
                .map((d) => (
                  <option key={d.slug} value={d.slug}>{d.name}</option>
                ))}
              <option value="both">Oba društva</option>
            </select>
          </div>

          <div>
            <label className="field-label mb-1.5 block" htmlFor="category">Vrsta</label>
            <select id="category" name="category" defaultValue={initial.category} className="input">
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label mb-1.5 block" htmlFor="publishedAt">Datum objave</label>
            <input id="publishedAt" name="publishedAt" type="date" value={publishedAt}
              onChange={(e) => setPublishedAt(e.target.value)} className="input" />
          </div>

          <div>
            <label className="field-label mb-1.5 block" htmlFor="slug">Adresa (slug)</label>
            <input id="slug" name="slug" defaultValue={initial.slug}
              placeholder="prazno = automatski" className="input" />
          </div>

          <div>
            <label className="field-label mb-1.5 block" htmlFor="tags">Oznake</label>
            <input id="tags" name="tags" defaultValue={initial.tags}
              placeholder="origami, Hirošima" className="input" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit"
            className="rounded-full bg-[var(--accent)] px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--accent-alt)]">
            Spremi
          </button>
          <Link href="/admin/posts"
            className="rounded-full border border-[var(--line)] bg-white px-6 py-3 text-sm font-bold transition-colors hover:border-[var(--ink)]">
            Odustani
          </Link>
          {initial.id ? (
            <button type="submit" form="delete-post"
              className="ml-auto text-xs font-bold text-red-600 underline underline-offset-4">
              Obriši objavu
            </button>
          ) : null}
        </div>
      </div>

      {/* ---------- right: live preview ---------- */}
      <aside className="min-w-0 xl:sticky xl:top-6 xl:h-fit">
        <PostPreview
          title={title}
          excerpt={excerpt}
          body={body}
          locale={locale}
          publishedAt={publishedAt}
          coverId={coverId}
          media={media}
          divisionLabel={divisionLabel}
          status={status}
        />
      </aside>
    </form>
  );
}

/** Kept outside PostForm so the delete button's form= reference stays valid. */
export function DeletePostForm({ id }: { id: number }) {
  return (
    <form id="delete-post" action={deletePostAction}>
      <input type="hidden" name="id" value={id} />
    </form>
  );
}
