'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { HjkgdMark } from './Motifs';
import { LOCALE_LABELS, LOCALES, type Locale } from '@/lib/i18n';

export interface HeaderNavItem {
  href: string;
  label: string;
  /**
   * The two domain entries carry their signature mark: a solid dot for
   * culture, an outlined one for business. Same red, different treatment.
   */
  dot?: { color: string; kind: 'disc' | 'ring' };
}

function NavDot({ dot, size = 7 }: { dot: { color: string; kind: 'disc' | 'ring' }; size?: number }) {
  return (
    <span
      aria-hidden
      className="shrink-0 rounded-full"
      style={
        dot.kind === 'disc'
          ? { width: size, height: size, background: dot.color }
          : { width: size, height: size, border: `1.5px solid ${dot.color}` }
      }
    />
  );
}

export function Header({
  home,
  nav,
  locale,
  contact,
  labels,
}: {
  home: string;
  nav: HeaderNavItem[];
  locale: Locale;
  contact: { href: string; label: string };
  labels: { menu: string; close: string };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const localeHref = (l: Locale) => {
    const rest = pathname.replace(/^\/(hr|en|ja)(?=\/|$)/, '') || '';
    return `/${l}${rest}`;
  };

  const isActive = (href: string) => {
    if (href === home) return pathname === home || pathname === `${home}/`;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Solid while the drawer is open as well as while scrolled: an open menu over a
  // transparent bar let the page show through behind the logo and the close button.
  const solid = scrolled || open;

  return (
    <>
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        solid
          ? 'bg-[var(--bg)]/92 shadow-[0_1px_0_var(--line)] backdrop-blur-md'
          : 'bg-transparent'
      }`}
    >
      {/* Language row */}
      <div className="hidden border-b border-[var(--line)]/60 lg:block">
        <div className="mx-auto flex max-w-[1400px] items-center justify-end gap-4 px-10 py-2 text-xs">
          {LOCALES.map((l) => (
            <Link
              key={l}
              href={localeHref(l)}
              lang={l === 'ja' ? 'ja' : l}
              className={`transition-colors hover:text-[var(--accent)] ${
                l === locale ? 'font-bold text-[var(--accent)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              {LOCALE_LABELS[l]}
            </Link>
          ))}
        </div>
      </div>

      {/* Main row */}
      <div className="mx-auto flex max-w-[1400px] items-stretch justify-between px-6 lg:px-10">
        <Link href={home} className="flex items-center py-4" aria-label="HJKGD">
          <HjkgdMark />
        </Link>

        <div className="flex items-stretch">
          <nav aria-label="Glavna navigacija" className="hidden items-stretch lg:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-2 px-4 text-sm font-bold transition-colors hover:text-[var(--accent)] ${
                  isActive(item.href) ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
                }`}
              >
                {item.dot ? <NavDot dot={item.dot} /> : null}
                {item.label}
                <span
                  aria-hidden
                  className={`absolute inset-x-4 bottom-3 h-0.5 origin-left rounded-full bg-[var(--accent)] transition-transform duration-300 ${
                    isActive(item.href) ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </Link>
            ))}
          </nav>

          <Link
            href={contact.href}
            className="ml-3 hidden items-center bg-[var(--accent)] px-7 text-sm font-bold text-white transition-colors hover:bg-[var(--accent-alt)] lg:flex"
          >
            {contact.label}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? labels.close : labels.menu}
            className="flex items-center px-3 py-4 lg:hidden"
          >
            <span className="relative block h-4 w-6" aria-hidden>
              <span
                className={`absolute left-0 block h-0.5 w-6 bg-current transition-all duration-300 ${
                  open ? 'top-[7px] rotate-45' : 'top-0'
                }`}
              />
              <span
                className={`absolute left-0 top-[7px] block h-0.5 w-6 bg-current transition-opacity duration-200 ${
                  open ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <span
                className={`absolute left-0 block h-0.5 w-6 bg-current transition-all duration-300 ${
                  open ? 'top-[7px] -rotate-45' : 'top-[14px]'
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      </header>

      {/* Mobile drawer.
          A SIBLING of <header>, not a child, and that is the whole fix. Scrolled past
          20 px the header gains backdrop-blur, and a backdrop-filter other than `none`
          makes an element the containing block for its position:fixed descendants. The
          drawer then resolved `top:64px; bottom:0` against the 64 px header box instead
          of the viewport, collapsed to no height, and the menu button looked dead —
          but only once you had scrolled, which is exactly what was reported. */}
      {open ? (
        <div className="fixed inset-x-0 bottom-0 top-[64px] z-40 overflow-y-auto bg-[var(--bg)] lg:hidden">
          <nav className="flex flex-col px-6 py-4">
            {nav.map((item, i) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 border-b border-[var(--line)] py-4 text-lg font-bold"
                style={{
                  animation: `hjkgd-drawer .4s cubic-bezier(.22,.68,.24,1) ${i * 45}ms both`,
                }}
              >
                {item.dot ? <NavDot dot={item.dot} size={9} /> : null}
                {item.label}
              </Link>
            ))}

            <Link
              href={contact.href}
              className="mt-6 bg-[var(--accent)] px-6 py-4 text-center font-bold text-white"
            >
              {contact.label}
            </Link>

            <div className="mt-8 flex gap-4 text-sm">
              {LOCALES.map((l) => (
                <Link
                  key={l}
                  href={localeHref(l)}
                  className={
                    l === locale ? 'font-bold text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                  }
                >
                  {LOCALE_LABELS[l]}
                </Link>
              ))}
            </div>
          </nav>

          <style>{`
            @keyframes hjkgd-drawer {
              from { opacity: 0; transform: translateY(12px); }
              to   { opacity: 1; transform: none; }
            }
          `}</style>
        </div>
      ) : null}
    </>
  );
}
