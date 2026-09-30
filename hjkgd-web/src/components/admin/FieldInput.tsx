'use client';

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Field, I18nText } from '@/blocks/types';
import type { Locale } from '@/lib/i18n';

export interface MediaOption {
  id: number;
  url: string;
  name: string;
  isImage: boolean;
}

/* ---------- shared media library --------------------------------------- */

interface MediaLibrary {
  media: MediaOption[];
  add: (items: MediaOption[]) => void;
}

const MediaCtx = createContext<MediaLibrary | null>(null);

/**
 * Holds the media list for a whole editor screen, so a file uploaded from one
 * picker immediately shows up in every other picker on the page.
 */
export function MediaLibraryProvider({
  initial,
  children,
}: {
  initial: MediaOption[];
  children: ReactNode;
}) {
  const [media, setMedia] = useState<MediaOption[]>(initial);

  const add = useCallback((items: MediaOption[]) => {
    setMedia((prev) => {
      const known = new Set(prev.map((m) => m.id));
      return [...items.filter((m) => !known.has(m.id)), ...prev];
    });
  }, []);

  const value = useMemo(() => ({ media, add }), [media, add]);
  return <MediaCtx.Provider value={value}>{children}</MediaCtx.Provider>;
}

/** Falls back to the prop-passed list when no provider is present. */
function useMediaLibrary(fallback: MediaOption[]): MediaLibrary {
  const ctx = useContext(MediaCtx);
  const noop = useCallback(() => {}, []);
  return ctx ?? { media: fallback, add: noop };
}

/** Live media list, so a preview can show a file uploaded moments ago. */
export function useMediaList(fallback: MediaOption[] = []): MediaOption[] {
  return useContext(MediaCtx)?.media ?? fallback;
}

type Value = unknown;
type OnChange = (next: Value) => void;

function asI18n(v: Value): I18nText {
  return v && typeof v === 'object' ? (v as I18nText) : {};
}

/**
 * Renders one field from a block schema. Every branch is driven by
 * `field.kind`, so a new block type needs no new admin code.
 */
export function FieldInput({
  field,
  value,
  onChange,
  locale,
  media,
}: {
  field: Field;
  value: Value;
  onChange: OnChange;
  locale: Locale;
  media: MediaOption[];
}) {
  switch (field.kind) {
    case 'text':
      return (
        <Labelled field={field}>
          <input
            className="input"
            value={typeof value === 'string' ? value : ''}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        </Labelled>
      );

    case 'i18nText': {
      const v = asI18n(value);
      return (
        <Labelled field={field} locale={locale}>
          <input
            className="input"
            value={v[locale] ?? ''}
            onChange={(e) => onChange({ ...v, [locale]: e.target.value })}
          />
        </Labelled>
      );
    }

    case 'i18nTextarea':
    case 'i18nMarkdown': {
      const v = asI18n(value);
      return (
        <Labelled
          field={field}
          locale={locale}
          hint={field.kind === 'i18nMarkdown' ? 'Markdown: **podebljano**, ## naslov, - lista' : undefined}
        >
          <textarea
            className="input font-mono text-[0.82rem]"
            rows={field.rows ?? 5}
            value={v[locale] ?? ''}
            onChange={(e) => onChange({ ...v, [locale]: e.target.value })}
          />
        </Labelled>
      );
    }

    case 'number':
      return (
        <Labelled field={field}>
          <input
            className="input"
            type="number"
            min={field.min}
            max={field.max}
            value={Number.isFinite(Number(value)) ? Number(value) : ''}
            onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
          />
        </Labelled>
      );

    case 'boolean':
      return (
        <label className="flex items-center gap-2.5 py-1.5 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={value === true}
            onChange={(e) => onChange(e.target.checked)}
          />
          <span className="font-medium">{field.label}</span>
        </label>
      );

    case 'select':
      return (
        <Labelled field={field}>
          <select
            className="input"
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">—</option>
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Labelled>
      );

    case 'media':
      return (
        <Labelled field={field}>
          <MediaField
            value={Number(value) || 0}
            onChange={(id) => onChange(id || null)}
            media={media}
          />
        </Labelled>
      );

    case 'repeater':
      return (
        <RepeaterField
          field={field}
          value={Array.isArray(value) ? (value as Record<string, unknown>[]) : []}
          onChange={onChange}
          locale={locale}
          media={media}
        />
      );

    default:
      return null;
  }
}

function Labelled({
  field,
  children,
  locale,
  hint,
}: {
  field: Field;
  children: React.ReactNode;
  locale?: Locale;
  hint?: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label className="field-label">{field.label}</label>
        {locale ? (
          <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[var(--accent)]">
            {locale}
          </span>
        ) : null}
      </div>
      {children}
      {(field.help || hint) && (
        <p className="mt-1 text-xs text-[var(--ink-muted)]">{field.help ?? hint}</p>
      )}
    </div>
  );
}

function MediaField({
  value,
  onChange,
  media: fallback,
}: {
  value: number;
  onChange: (id: number) => void;
  media: MediaOption[];
}) {
  const { media, add } = useMediaLibrary(fallback);
  const selected = media.find((m) => m.id === value);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();

  async function upload(files: FileList | null) {
    if (!files || !files.length) return;
    setBusy(true);
    setError(null);

    const body = new FormData();
    for (const f of Array.from(files)) body.append('files', f);

    try {
      const res = await fetch('/api/admin/media', { method: 'POST', body });
      const data = (await res.json()) as {
        media?: MediaOption[];
        error?: string;
      };
      if (!res.ok || !data.media?.length) {
        setError(data.error || 'Prijenos nije uspio.');
        return;
      }
      add(data.media);
      // Select what was just uploaded — that is almost always the intent.
      onChange(data.media[0].id);
      setOpen(false);
    } catch {
      setError('Prijenos nije uspio. Provjerite vezu.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        {selected?.isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={selected.url}
            alt=""
            className="h-14 w-20 shrink-0 rounded-lg border border-[var(--line)] object-cover"
          />
        ) : (
          <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg border border-dashed border-[var(--line)] text-[0.65rem] text-[var(--ink-muted)]">
            {selected ? 'PDF' : 'prazno'}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-[var(--ink-muted)]">
            {selected ? selected.name : 'Nije odabrano'}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="text-xs font-bold text-[var(--accent)]"
            >
              {open ? 'Zatvori' : 'Odaberi'}
            </button>

            {/* A label, not a button: a nested <form> is illegal here. */}
            <label
              htmlFor={inputId}
              className={`cursor-pointer text-xs font-bold ${
                busy ? 'text-[var(--ink-muted)]' : 'text-[var(--accent)]'
              }`}
            >
              {busy ? 'Prenosim…' : '+ Prenesi sliku'}
            </label>
            <input
              id={inputId}
              type="file"
              multiple
              accept="image/*,application/pdf"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                void upload(e.target.files);
                e.target.value = '';
              }}
            />

            {value ? (
              <button
                type="button"
                onClick={() => onChange(0)}
                className="text-xs font-bold text-[var(--ink-muted)]"
              >
                Ukloni
              </button>
            ) : null}
          </div>
          {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
        </div>
      </div>

      {open ? (
        <div className="mt-3 rounded-xl border border-[var(--line)] bg-white p-3">
          <label
            htmlFor={inputId}
            className="mb-3 flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-[var(--line)] py-3 text-xs font-bold text-[var(--accent)] hover:bg-[var(--bg)]"
          >
            {busy ? 'Prenosim…' : '+ Prenesi novu datoteku'}
          </label>

          {media.length === 0 ? (
            <p className="p-3 text-xs text-[var(--ink-muted)]">
              Medijateka je prazna — prenesite prvu datoteku gore.
            </p>
          ) : (
            <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto">
              {media.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onChange(m.id);
                    setOpen(false);
                  }}
                  title={m.name}
                  className={`overflow-hidden rounded-lg border-2 transition-colors ${
                    m.id === value ? 'border-[var(--accent)]' : 'border-transparent hover:border-[var(--line)]'
                  }`}
                >
                  {m.isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.url} alt="" className="aspect-[4/3] w-full object-cover" />
                  ) : (
                    <span className="flex aspect-[4/3] items-center justify-center bg-[var(--bg-alt)] text-[0.6rem]">
                      PDF
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function RepeaterField({
  field,
  value,
  onChange,
  locale,
  media,
}: {
  field: Extract<Field, { kind: 'repeater' }>;
  value: Record<string, unknown>[];
  onChange: OnChange;
  locale: Locale;
  media: MediaOption[];
}) {
  const move = (from: number, to: number) => {
    if (to < 0 || to >= value.length) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div>
      <label className="field-label mb-2 block">{field.label}</label>

      <div className="space-y-3">
        {value.map((row, i) => (
          <div key={i} className="rounded-lg border border-[var(--line)] bg-[var(--bg-alt)] p-3">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--ink-muted)]">
                {field.itemLabel} {i + 1}
              </span>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                  className="font-bold disabled:opacity-30"
                  aria-label="Pomakni gore"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === value.length - 1}
                  className="font-bold disabled:opacity-30"
                  aria-label="Pomakni dolje"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  className="font-bold text-red-600"
                >
                  Obriši
                </button>
              </div>
            </div>

            <div className="space-y-3 rounded-md bg-white p-3">
              {field.fields.map((sub) => (
                <FieldInput
                  key={sub.name}
                  field={sub}
                  value={row[sub.name]}
                  locale={locale}
                  media={media}
                  onChange={(v) => {
                    const next = [...value];
                    next[i] = { ...next[i], [sub.name]: v };
                    onChange(next);
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onChange([...value, {}])}
        className="mt-3 rounded-lg border border-dashed border-[var(--line)] px-4 py-2 text-xs font-bold text-[var(--accent)] hover:bg-white"
      >
        + Dodaj {field.itemLabel.toLowerCase()}
      </button>

      {field.help ? <p className="mt-1 text-xs text-[var(--ink-muted)]">{field.help}</p> : null}
    </div>
  );
}
