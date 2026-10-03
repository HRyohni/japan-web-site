'use client';

import { useState } from 'react';
import Link from 'next/link';

import { LOCALES, type Locale } from '@/lib/i18n';
import type { I18nText } from '@/blocks/types';
import { FieldInput, type MediaOption } from './FieldInput';
import { SectionPreview } from './SectionPreview';
import { saveSectionAction, deleteSectionAction } from '@/app/admin/actions';

export function SectionForm({
  initial,
  media,
  divisions,
}: {
  initial: {
    id: number;
    slug: string;
    division: string;
    status: string;
    name: I18nText;
    lead: string;
    leadRole: I18nText;
    body: I18nText;
    orderIndex: number;
  };
  media: MediaOption[];
  divisions: { slug: string; name: string }[];
}) {
  const [locale, setLocale] = useState<Locale>('hr');
  const [name, setName] = useState<I18nText>(initial.name);
  const [leadRole, setLeadRole] = useState<I18nText>(initial.leadRole);
  const [body, setBody] = useState<I18nText>(initial.body);

  // Kontrolirani da ih pregled prati dok se pise.
  const [lead, setLead] = useState(initial.lead);
  const [division, setDivision] = useState(initial.division);
  const [status, setStatus] = useState(initial.status);

  const isNew = !initial.id;

  return (
    <form
      action={saveSectionAction}
      className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,460px)]"
    >
      <input type="hidden" name="id" value={initial.id} />
      {LOCALES.map((l) => (
        <input key={`n-${l}`} type="hidden" name={`name.${l}`} value={name[l] ?? ''} />
      ))}
      {LOCALES.map((l) => (
        <input key={`r-${l}`} type="hidden" name={`leadRole.${l}`} value={leadRole[l] ?? ''} />
      ))}
      {LOCALES.map((l) => (
        <input key={`b-${l}`} type="hidden" name={`body.${l}`} value={body[l] ?? ''} />
      ))}

      {/* ---------- lijevo: uređivač ---------- */}
      <div className="min-w-0 space-y-5">
      <div className="space-y-5 rounded-xl border border-[var(--line)] bg-white p-6">
        <div className="flex items-center justify-between">
          {/* Nova sekcija jos nema adresu — slug se izvede iz naziva. */}
          <p className="text-sm font-extrabold">
            {isNew ? 'Nova sekcija' : `/hr/sekcije/${initial.slug}`}
          </p>
          <div className="flex overflow-hidden rounded-lg border border-[var(--line)]">
            {LOCALES.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLocale(l)}
                className={`px-3 py-1.5 text-xs font-bold ${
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
            field={{ kind: 'i18nText', name: 'name', label: 'Naziv sekcije' }}
            value={name}
            onChange={(v) => setName(v as I18nText)}
            locale={locale}
            media={media}
          />
          <div>
            <label className="field-label mb-1.5 block" htmlFor="lead">
              Voditelj
            </label>
            <input
              id="lead"
              name="lead"
              value={lead}
              onChange={(e) => setLead(e.target.value)}
              className="input"
            />
          </div>
          <FieldInput
            field={{ kind: 'i18nText', name: 'leadRole', label: 'Titula voditelja' }}
            value={leadRole}
            onChange={(v) => setLeadRole(v as I18nText)}
            locale={locale}
            media={media}
          />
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
          <div>
            <label className="field-label mb-1.5 block" htmlFor="orderIndex">
              Redoslijed
            </label>
            <input
              id="orderIndex"
              name="orderIndex"
              type="number"
              defaultValue={initial.orderIndex}
              className="input"
            />
          </div>
        </div>

        <FieldInput
          field={{ kind: 'i18nMarkdown', name: 'body', label: 'Opis sekcije', rows: 16 }}
          value={body}
          onChange={(v) => setBody(v as I18nText)}
          locale={locale}
          media={media}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="rounded-full bg-[var(--accent)] px-7 py-3 text-sm font-bold text-white transition-colors hover:bg-[var(--accent-alt)]"
        >
          {isNew ? 'Stvori sekciju' : 'Spremi'}
        </button>
        <Link
          href="/admin/sekcije"
          className="rounded-full border border-[var(--line)] bg-white px-6 py-3 text-sm font-bold transition-colors hover:border-[var(--ink)]"
        >
          Odustani
        </Link>

        {/* Brisanje ide kroz vlastitu formu — forma se ne smije ugnijezditi. */}
        {!isNew ? (
          <button
            type="submit"
            form="delete-section"
            className="ml-auto text-xs font-bold text-red-600 underline underline-offset-4"
          >
            Obriši sekciju
          </button>
        ) : null}
      </div>
      </div>

      {/* ---------- desno: pregled ---------- */}
      <aside className="min-w-0 xl:sticky xl:top-6 xl:h-fit">
        <SectionPreview
          name={name}
          lead={lead}
          leadRole={leadRole}
          body={body}
          division={division}
          slug={initial.slug}
          status={status}
          locale={locale}
        />
      </aside>
    </form>
  );
}

/**
 * Stoji izvan SectionForma da `form="delete-section"` ima na sto pokazati —
 * forma unutar forme nije dopustena.
 */
export function DeleteSectionForm({ id }: { id: number }) {
  return (
    <form id="delete-section" action={deleteSectionAction}>
      <input type="hidden" name="id" value={id} />
    </form>
  );
}
