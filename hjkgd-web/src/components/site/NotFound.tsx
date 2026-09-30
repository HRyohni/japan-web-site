'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isLocale, DEFAULT_LOCALE, type Locale } from '@/lib/i18n';

/**
 * Sadrzaj 404 stranice.
 *
 * Klijentska je komponenta samo zato da iz adrese izvuce jezik — not-found.tsx
 * u Nextu ne dobiva params, pa bi inace posjetitelj na /en/... dobio hrvatski.
 */

const T: Record<Locale, {
  title: string;
  lead: string;
  home: string;
  other: string;
  news: string;
  contact: string;
}> = {
  hr: {
    title: 'Stranica nije nađena',
    lead: 'Adresa koju ste otvorili ne postoji ili je premještena. Stara stranica društva imala je drukčije adrese, pa stari link možda više ne vodi nikamo.',
    home: 'Natrag na naslovnicu',
    other: 'Ili pokušajte ovdje',
    news: 'Vijesti',
    contact: 'Kontakt',
  },
  en: {
    title: 'Page not found',
    lead: 'This address does not exist or has moved. The society’s old website used different addresses, so an old link may no longer lead anywhere.',
    home: 'Back to the home page',
    other: 'Or try here',
    news: 'News',
    contact: 'Contact',
  },
  ja: {
    title: 'ページが見つかりません',
    lead: 'このアドレスは存在しないか、移動しました。旧サイトとはアドレスの構成が異なるため、古いリンクは繋がらないことがあります。',
    home: 'ホームへ戻る',
    other: 'こちらもご覧ください',
    news: 'ニュース',
    contact: 'お問い合わせ',
  },
};

export function NotFoundContent() {
  const pathname = usePathname() ?? '';
  const first = pathname.split('/').filter(Boolean)[0] ?? '';
  const locale: Locale = isLocale(first) ? first : DEFAULT_LOCALE;
  const t = T[locale];
  const base = `/${locale}`;

  return (
    <section className="relative overflow-hidden bg-[var(--bg)]">
      {/* Isti krug kao u herou, samo presjecen rubom — znak da je nesto nedovrseno. */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <svg
          viewBox="0 0 1440 720"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <circle cx="1190" cy="300" r="286" fill="var(--accent)" opacity="0.14" />
          <circle
            cx="1190"
            cy="300"
            r="286"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeDasharray="14 18"
            opacity="0.5"
          />
        </svg>
      </div>

      <div className="relative mx-auto w-full max-w-[1180px] px-6 py-28 md:px-10 md:py-40">
        <p
          className="display text-[clamp(4rem,12vw,9rem)] leading-none text-[var(--accent)]"
          aria-hidden
        >
          404
        </p>

        <h1 className="display mt-4 text-[clamp(1.8rem,4vw,3rem)]">{t.title}</h1>

        <p className="mt-6 max-w-xl leading-relaxed text-[var(--ink-muted)]">{t.lead}</p>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            href={base}
            className="group inline-flex min-w-[210px] items-center justify-between gap-6 rounded-[var(--radius)] bg-[var(--accent)] px-7 py-4 text-sm font-bold text-white transition-colors hover:bg-[var(--accent-alt)]"
          >
            <span>{t.home}</span>
            <span
              aria-hidden
              className="flex h-6 w-6 items-center justify-center rounded-full bg-white/25 transition-transform duration-300 group-hover:translate-x-1"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
            </span>
          </Link>
        </div>

        <div className="mt-12 border-t border-[var(--line)] pt-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            {t.other}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-7 gap-y-2 text-sm font-bold">
            <Link className="text-[var(--accent)] hover:underline" href={`${base}/vijesti`}>
              {t.news}
            </Link>
            <Link className="text-[var(--accent)] hover:underline" href={`${base}/gospodarstvo`}>
              Gospodarstvo
            </Link>
            <Link className="text-[var(--accent)] hover:underline" href={`${base}/kultura`}>
              Kultura
            </Link>
            <Link className="text-[var(--accent)] hover:underline" href={`${base}/kontakt`}>
              {t.contact}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
