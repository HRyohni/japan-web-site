'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Two images stacked, with a draggable divider that wipes between them.
 *
 * Works with mouse, touch and keyboard (arrows move the divider, Home/End
 * jump to the ends), so it is usable without a pointer.
 */
export function BeforeAfter({
  beforeUrl,
  afterUrl,
  beforeAlt = '',
  afterAlt = '',
  beforeLabel,
  afterLabel,
  ratio = '16 / 10',
}: {
  beforeUrl: string;
  afterUrl: string;
  beforeAlt?: string;
  afterAlt?: string;
  beforeLabel?: string;
  afterLabel?: string;
  ratio?: string;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [pct, setPct] = useState(50);
  const [dragging, setDragging] = useState(false);

  const setFromClientX = useCallback((clientX: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.width === 0) return;
    setPct(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  }, []);

  // Listeners live on window so the drag survives leaving the element.
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      e.preventDefault();
      setFromClientX(e.clientX);
    };
    const up = () => setDragging(false);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [dragging, setFromClientX]);

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') setPct((p) => Math.max(0, p - step));
    else if (e.key === 'ArrowRight') setPct((p) => Math.min(100, p + step));
    else if (e.key === 'Home') setPct(0);
    else if (e.key === 'End') setPct(100);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={wrapRef}
      className={`relative w-full touch-none select-none overflow-hidden rounded-2xl bg-[var(--wash)] ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{ aspectRatio: ratio }}
      onPointerDown={(e) => {
        setDragging(true);
        setFromClientX(e.clientX);
      }}
    >
      {/* Before fills the frame */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={beforeUrl}
        alt={beforeAlt}
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* After is clipped to the divider position */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={afterUrl}
          alt={afterAlt}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>

      {beforeLabel ? (
        <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-black/55 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
          {beforeLabel}
        </span>
      ) : null}
      {afterLabel ? (
        <span
          className="pointer-events-none absolute left-4 top-4 rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-bold text-white transition-opacity"
          style={{ opacity: pct > 12 ? 1 : 0 }}
        >
          {afterLabel}
        </span>
      ) : null}

      {/* The divider itself */}
      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,.15)]"
        style={{ left: `${pct}%`, transform: 'translateX(-50%)' }}
      />

      <button
        type="button"
        role="slider"
        aria-label="Povuci za usporedbu"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          e.stopPropagation();
          setDragging(true);
        }}
        className="absolute top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/10 transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        style={{ left: `${pct}%`, cursor: dragging ? 'grabbing' : 'grab' }}
      >
        <span aria-hidden className="text-sm font-bold leading-none text-[var(--ink)]">
          ‹›
        </span>
      </button>
    </div>
  );
}
