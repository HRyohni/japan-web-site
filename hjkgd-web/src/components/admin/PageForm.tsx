'use client';

import { useState } from 'react';
import Link from 'next/link';

import { LOCALES, type Locale } from '@/lib/i18n';
import type { BlockInstance, I18nText } from '@/blocks/types';
import { BlockEditor } from './BlockEditor';
import {
  FieldInput,
  MediaLibraryProvider,
  useMediaList,
  type MediaOption,
} from './FieldInput';
import { PagePreview } from './PagePreview';
import { savePageAction } from '@/app/admin/actions';

export interface PageFormValues {
  id: number;
  slug: string;
  division: string;
  status: string;
  title: I18nText;
  seo: I18nText;
  navOrder: number;
  blocks: BlockInstance[];
}

export function PageForm(props: {
  initial: PageFormValues;
  media: MediaOption[];
  divisions: { slug: string; name: string }[];
}) {
  // The provider sits above the form so the preview sees freshly uploaded images too.
  return (
    <MediaLibraryProvider initial={props.media}>
      <PageFormInner {...props} />
    </MediaLibraryProvider>
  );
}

function PageFormInner({
  initial,
  media: fallbackMedia,
  divisions,
}: {
  initial: PageFormValues;
  media: MediaOption[];
  divisions: { slug: string; name: string }[];
}) {
  const media = useMediaList(fallbackMedia);

  const [locale, setLocale] = useState<Locale>('hr');
  const [title, setTitle] = useState<I18nText>(initial.title);
  const [seo, setSeo] = useState<I18nText>(initial.seo);

  // Controlled so the preview follows them as they change.
  const [slug, setSlug] = useState(initial.slug);
  const [division, setDivision] = useState(initial.division);
  const [status, setStatus] = useState(initial.status);
  const [blocks, setBlocks] = useState<BlockInstance[]>(initial.blocks);

  return (
    <form
      action={savePageAction}
      className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)]"
    >
      <input type="hidden" name="id" value={initial.id} />
      {LOCALES.map((l) => (
        <input key={`t-${l}`} type="hidden" name={`title.${l}`} value={title[l] ?? ''} />
      ))}
      {LOCALES.map((l) => (
        <input key={`s-${l}`} type="hidden" name={`seo.${l}`} value={seo[l] ?? ''} />
      ))}

      {/* ---------- left: the editor ---------- */}
      <div className="min-w-0 space-y-6">
        <div className="rounded-xl border border-[var(--line)] bg-white p-6">
          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm font-extrabold">Osnovno</p>
            <div className="flex overflow-hidden rounded-lg border border-[var(--line)]">
              {LOCALES.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLocale(l)}
                  className={`px-3 py-1.5 text-xs font-bold transition-colors ${
                    l === locale
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-white text-[var(--ink-muted)]'
                  }`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <FieldInput
              field={{ kind: 'i18nText', name: 'title', label: 'Naslov stranice' }}
              value={title}
              onChange={(v) => setTitle(v as I18nText)}
              locale={locale}
              media={media}
            />

            <div>
              <label className="field-label mb-1.5 block" htmlFor="slug">
                Adresa (slug)
              </label>
              <input
                id="slug"
                name="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="npr. o-nama"
                className="input"
              />
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Upišite <code>index</code> za naslovnicu odjela.
              </p>
            </div>

            <div>
              <label className="field-label mb-1.5 block" htmlFor="division">
                Odjel
              </label>
              <select
                id="division"
                name="division"
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="input"
              >
                {divisions.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label mb-1.5 block" htmlFor="status">
                Status
              </label>
              <select
                id="status"
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="input"
              >
                <option value="draft">Skica</option>
                <option value="published">Objavljeno</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <FieldInput
                field={{
                  kind: 'i18nTextarea',
                  name: 'seo',
                  label: 'Opis za tražilice',
                  rows: 2,
                }}
                value={seo}
                onChange={(v) => setSeo(v as I18nText)}
                locale={locale}
                media={media}
              />
            </div>

            <input type="hidden" name="navOrder" value={initial.navOrder} />
          </div>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--bg-alt)] p-5">
          <BlockEditor
            name="blocks"
            initial={initial.blocks}
            media={media}
            onBlocksChange={setBlocks}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-bold text-white"
          >
            Spremi stranicu
          </button>
          <Link
            href="/admin/pages"
            className="rounded-lg border border-[var(--line)] bg-white px-5 py-2.5 text-sm font-bold"
          >
            Odustani
          </Link>
        </div>
      </div>

      {/* ---------- right: live sketch ---------- */}
      <aside className="min-w-0 xl:sticky xl:top-6 xl:h-fit">
        <PagePreview
          title={title}
          slug={slug}
          division={division}
          status={status}
          blocks={blocks}
          locale={locale}
          media={media}
        />
      </aside>
    </form>
  );
}
