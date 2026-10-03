'use client';

import { useEffect, useState } from 'react';
import { BLOCK_SCHEMAS, BLOCK_GROUPS, getBlockSchema } from '@/blocks/schemas';
import { newBlockId, type BlockInstance } from '@/blocks/types';
import { LOCALES, type Locale } from '@/lib/i18n';
import { FieldInput, type MediaOption } from './FieldInput';

/**
 * The page builder. Blocks are kept in React state and serialised into a
 * hidden input, so the whole tree is submitted with the surrounding form.
 */
export function BlockEditor({
  name,
  initial,
  media,
  onBlocksChange,
}: {
  name: string;
  initial: BlockInstance[];
  media: MediaOption[];
  /**
   * Reports the current tree upward so a preview can draw it. Blocks stay owned
   * here — lifting the state would push every keystroke in a nested field through
   * the parent, and the editor is the only thing that needs to re-render on one.
   * Fired from an effect rather than from the setters so the parent is never asked
   * to update while this component is still rendering.
   */
  onBlocksChange?: (blocks: BlockInstance[]) => void;
}) {
  const [blocks, setBlocks] = useState<BlockInstance[]>(initial);

  useEffect(() => {
    onBlocksChange?.(blocks);
    // onBlocksChange is a parent setter; including it would re-fire on every
    // parent render for callers that pass an inline arrow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks]);

  const [locale, setLocale] = useState<Locale>('hr');
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(initial[0]?.id ?? null);

  const update = (id: string, data: Record<string, unknown>) =>
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, data } : b)));

  const remove = (id: string) => setBlocks((bs) => bs.filter((b) => b.id !== id));

  const move = (index: number, delta: number) => {
    const to = index + delta;
    if (to < 0 || to >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(index, 1);
    next.splice(to, 0, item);
    setBlocks(next);
  };

  const add = (type: string) => {
    const schema = getBlockSchema(type);
    if (!schema) return;
    const block: BlockInstance = {
      id: newBlockId(),
      type,
      data: structuredClone(schema.defaults),
    };
    setBlocks((bs) => [...bs, block]);
    setOpenId(block.id);
    setAdding(false);
  };

  const duplicate = (block: BlockInstance) => {
    const copy: BlockInstance = {
      id: newBlockId(),
      type: block.type,
      data: structuredClone(block.data),
    };
    const i = blocks.findIndex((b) => b.id === block.id);
    const next = [...blocks];
    next.splice(i + 1, 0, copy);
    setBlocks(next);
    setOpenId(copy.id);
  };

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(blocks)} />

      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm font-bold">
          Blokovi <span className="text-[var(--ink-muted)]">({blocks.length})</span>
        </p>

        {/* One language at a time keeps the form readable. */}
        <div className="flex overflow-hidden rounded-lg border border-[var(--line)]">
          {LOCALES.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLocale(l)}
              className={`px-3 py-1.5 text-xs font-bold transition-colors ${
                l === locale
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-white text-[var(--ink-muted)] hover:bg-[var(--bg-alt)]'
              }`}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {blocks.map((block, i) => {
          const schema = getBlockSchema(block.type);
          const isOpen = openId === block.id;
          return (
            <div
              key={block.id}
              className="overflow-hidden rounded-xl border border-[var(--line)] bg-white"
            >
              <div className="flex items-center gap-2 px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : block.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <span
                    aria-hidden
                    className={`text-xs transition-transform ${isOpen ? 'rotate-90' : ''}`}
                  >
                    ▸
                  </span>
                  <span className="truncate text-sm font-bold">
                    {schema?.label ?? block.type}
                  </span>
                  {!schema ? (
                    <span className="rounded bg-red-50 px-1.5 py-0.5 text-[0.65rem] text-red-700">
                      nepoznat blok
                    </span>
                  ) : null}
                  {schema?.dynamic ? (
                    <span className="rounded bg-[var(--bg-alt)] px-1.5 py-0.5 text-[0.65rem] text-[var(--ink-muted)]">
                      auto
                    </span>
                  ) : null}
                </button>

                <div className="flex shrink-0 items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="px-1 font-bold disabled:opacity-25"
                    aria-label="Gore"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === blocks.length - 1}
                    className="px-1 font-bold disabled:opacity-25"
                    aria-label="Dolje"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicate(block)}
                    className="px-1 font-bold text-[var(--ink-muted)]"
                    title="Dupliciraj"
                  >
                    ⧉
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(block.id)}
                    className="px-1 font-bold text-red-600"
                    title="Obriši"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {isOpen && schema ? (
                <div className="space-y-4 border-t border-[var(--line)] bg-[var(--bg)] p-4">
                  <p className="text-xs text-[var(--ink-muted)]">{schema.description}</p>
                  {schema.fields.map((f) => (
                    <FieldInput
                      key={f.name}
                      field={f}
                      value={block.data?.[f.name]}
                      locale={locale}
                      media={media}
                      onChange={(v) => update(block.id, { ...block.data, [f.name]: v })}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Add-block menu, grouped by kind */}
      <div className="mt-4">
        {adding ? (
          <div className="rounded-xl border border-[var(--line)] bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-bold">Dodaj blok</p>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="text-xs font-bold text-[var(--ink-muted)]"
              >
                Odustani
              </button>
            </div>
            <div className="space-y-4">
              {BLOCK_GROUPS.map((group) => {
                const items = BLOCK_SCHEMAS.filter((b) => b.group === group);
                if (!items.length) return null;
                return (
                  <div key={group}>
                    <p className="field-label mb-1.5">{group}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {items.map((b) => (
                        <button
                          key={b.type}
                          type="button"
                          onClick={() => add(b.type)}
                          className="rounded-lg border border-[var(--line)] px-3 py-2.5 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-alt)]"
                        >
                          <span className="block text-sm font-bold">{b.label}</span>
                          <span className="mt-0.5 block text-xs leading-snug text-[var(--ink-muted)]">
                            {b.description}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="w-full rounded-xl border border-dashed border-[var(--line)] py-3.5 text-sm font-bold text-[var(--accent)] transition-colors hover:bg-white"
          >
            + Dodaj blok
          </button>
        )}
      </div>
    </div>
  );
}
