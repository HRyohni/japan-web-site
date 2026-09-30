'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from 'react';

/**
 * Motion primitives.
 *
 * Everything here degrades safely: if IntersectionObserver never fires, or the
 * visitor prefers reduced motion, content is shown immediately rather than
 * left invisible.
 */

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Fires once, when the element first scrolls into view. */
function useInView<T extends HTMLElement>(rootMargin = '0px 0px -12% 0px') {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    // Already on screen at mount (above the fold): show without waiting.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      setInView(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            io.disconnect();
          }
        }
      },
      { rootMargin, threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin]);

  return { ref, inView };
}

export type RevealVariant = 'up' | 'left' | 'right' | 'scale';

/** Fades and slides its children in as they enter the viewport. */
export function Reveal({
  children,
  variant = 'up',
  delay = 0,
  as: Tag = 'div',
  className = '',
  style,
}: {
  children: ReactNode;
  variant?: RevealVariant;
  /** Milliseconds; use to stagger siblings. */
  delay?: number;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <Tag
      ref={ref}
      data-reveal={variant}
      data-shown={inView ? 'true' : 'false'}
      className={className}
      style={{ ...style, ['--delay' as string]: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

/** Counts up to a target once visible. Non-numeric values render unchanged. */
export function CountUp({
  value,
  duration = 1600,
  className = '',
}: {
  value: string;
  duration?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const [display, setDisplay] = useState<string>('');

  // Split "30+" into 30 and "+", so suffixes survive the animation.
  const match = /^(\D*)(\d[\d\s.,]*)(.*)$/.exec(value.trim());
  const prefix = match?.[1] ?? '';
  const digits = match?.[2]?.replace(/[\s.,]/g, '') ?? '';
  const suffix = match?.[3] ?? '';
  const target = Number(digits);
  const animatable = match != null && Number.isFinite(target) && target > 0;

  useEffect(() => {
    if (!animatable) return;
    if (!inView) {
      setDisplay(`${prefix}0${suffix}`);
      return;
    }
    if (prefersReducedMotion()) {
      setDisplay(value);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutExpo, so it lands softly on the final number.
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplay(`${prefix}${Math.round(target * eased)}${suffix}`);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, animatable, target, duration, prefix, suffix, value]);

  if (!animatable) return <span className={className}>{value}</span>;

  return (
    <span ref={ref} className={className}>
      {display || `${prefix}0${suffix}`}
    </span>
  );
}

/**
 * Translates its children against the scroll direction, and optionally grows
 * them as the section passes. `speed` is a fraction of scroll distance;
 * `scale` is how much bigger it gets across one viewport of scrolling.
 */
export function Parallax({
  children,
  speed = 0.12,
  scale = 0,
  className = '',
}: {
  children: ReactNode;
  speed?: number;
  scale?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [t, setT] = useState({ offset: 0, zoom: 1 });

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Distance of this element's centre from the viewport centre.
      const fromCentre = rect.top + rect.height / 2 - vh / 2;
      // -1 above the fold, 0 centred, +1 below: drives the zoom.
      const progress = Math.max(-1, Math.min(1, fromCentre / vh));
      setT({ offset: -fromCentre * speed, zoom: 1 + (0.5 - progress / 2) * scale });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [speed, scale]);

  return (
    <div ref={ref} className={className}>
      <div
        style={{
          transform: `translate3d(0, ${t.offset.toFixed(1)}px, 0) scale(${t.zoom.toFixed(3)})`,
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Thin bar across the very top showing how far down the page you are.
 * Deliberately 2px and in the accent colour - it should register at the edge
 * of vision, not compete with the content.
 */
export function ScrollProgress() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setPct(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] bg-transparent"
    >
      <div
        className="h-full origin-left bg-[var(--accent)]"
        style={{ transform: `scaleX(${pct})`, transition: 'transform .12s linear' }}
      />
    </div>
  );
}

/** Splits a heading into words that rise in sequence. */
export function RevealWords({
  text,
  className = '',
  delay = 0,
  step = 65,
}: {
  text: string;
  className?: string;
  delay?: number;
  step?: number;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  const lines = text.split('\n').filter(Boolean);
  let index = 0;

  return (
    <span ref={ref} className={className}>
      {lines.map((line, li) => (
        <span key={li} className="block">
          {line.split(' ').map((word) => {
            const d = delay + index++ * step;
            return (
              <span key={`${li}-${index}`} className="inline-block overflow-hidden align-bottom">
                <span
                  className="inline-block"
                  style={{
                    transform: inView ? 'none' : 'translateY(100%)',
                    opacity: inView ? 1 : 0,
                    transition: `transform .8s cubic-bezier(.22,.68,.24,1) ${d}ms, opacity .8s ease ${d}ms`,
                  }}
                >
                  {word}
                </span>
                {' '}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}
