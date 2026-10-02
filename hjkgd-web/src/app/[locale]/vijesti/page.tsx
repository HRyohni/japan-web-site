import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Band, Container, Eyebrow } from '@/components/ui/primitives';
import { Reveal } from '@/components/site/motion';
import { AccentRegion } from '@/components/site/DivisionTheme';
import { CardPattern } from '@/components/site/CardPattern';
import { DIVISIONS, DIVISION_SLUGS, getDivision } from '@/config/divisions';
import { isLocale, pick, t, formatDate, type Locale } from '@/lib/i18n';
import { listPosts } from '@/lib/repo';

export const dynamic = 'force-dynamic';

const PER_PAGE = 12;

/** One news list for the whole society; each card is tagged with its domain. */
export default async function NewsIndex({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ str?: string; odjel?: string }>;
}) {
  const { locale: raw } = await params;
  const { str, odjel } = await searchParams;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;

  const base = `/${locale}`;
  const page = Math.max(1, Number(str) || 1);
  const filter = odjel && getDivision(odjel) ? odjel : undefined;

  const posts = listPosts({
    division: filter,
    status: 'published',
    limit: PER_PAGE + 1,
    offset: (page - 1) * PER_PAGE,
  });
  const hasMore = posts.length > PER_PAGE;
  const visible = posts.slice(0, PER_PAGE);

  const tabs = [
    { slug: undefined, label: { hr: 'Sve', en: 'All', ja: 'すべて' }, dot: undefined },
    ...DIVISION_SLUGS.map((s) => ({
      slug: s,
      label: DIVISIONS[s].name,
      dot: DIVISIONS[s].accent.accent,
    })),
  ];

  return (
    <>
      <Band tone="plain" className="border-b border-[var(--line)]">
        <Container className="py-16 md:py-24">
          <Reveal>
            <Eyebrow className="mb-5">{t('news.eyebrow', locale)}</Eyebrow>
            <h1 className="display text-[clamp(2rem,4.6vw,3.4rem)]">
              {t('news.latest', locale)}
            </h1>
          </Reveal>

          <Reveal delay={120}>
            <nav className="mt-9 flex flex-wrap gap-2">
              {tabs.map((tab) => {
                const active = filter === tab.slug;
                const href = tab.slug ? `${base}/vijesti?odjel=${tab.slug}` : `${base}/vijesti`;
                return (
                  <Link
                    key={tab.slug ?? 'all'}
                    href={href}
                    className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition-colors ${
                      active
                        ? 'border-transparent bg-[var(--ink)] text-[var(--bg)]'
                        : 'border-[var(--line)] text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {tab.dot ? (
                      <span
                        aria-hidden
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: tab.dot }}
                      />
                    ) : null}
                    {pick(tab.label, locale)}
                  </Link>
                );
              })}
            </nav>
          </Reveal>
        </Container>
      </Band>

      <Band tone="plain">
        <Container className="py-16 md:py-20">
          {visible.length === 0 ? (
            <p className="py-16 text-center text-[var(--ink-muted)]">
              {t('common.noPosts', locale)}
            </p>
          ) : (
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((p, i) => {
                const d = getDivision(p.division === 'both' ? 'kulturno' : p.division);
                const card = (
                  <Link href={`${base}/vijesti/${p.slug}`} className="h-full">
                    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)] transition-all duration-500 hover:-translate-y-1.5 hover:border-[var(--accent)] hover:shadow-2xl hover:shadow-black/[0.07]">
                      <div className="overflow-hidden">
                        {p.cover ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.cover.url}
                            alt={pick(p.cover.alt, locale)}
                            className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                          />
                        ) : (
                          <CardPattern
                            seed={p.slug}
                            className="aspect-[16/10] w-full transition-transform duration-700 group-hover:scale-[1.06]"
                          />
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-7">
                        <div className="flex items-center gap-3 text-xs font-bold tracking-widest">
                          <span className="text-[var(--accent)]">
                            {p.publishedAt ? formatDate(p.publishedAt, locale) : ''}
                          </span>
                          {d ? (
                            <span className="flex items-center gap-1.5 text-[var(--ink-muted)]">
                              <span
                                aria-hidden
                                className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]"
                              />
                              {pick(d.name, locale)}
                            </span>
                          ) : null}
                        </div>
                        <h2 className="mt-3 text-lg font-bold leading-snug">
                          {pick(p.title, locale)}
                        </h2>
                        {pick(p.excerpt, locale) ? (
                          <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--ink-muted)]">
                            {pick(p.excerpt, locale)}
                          </p>
                        ) : null}
                      </div>
                    </article>
                  </Link>
                );

                return (
                  <Reveal key={p.id} delay={(i % 3) * 90}>
                    {d ? <AccentRegion division={d}>{card}</AccentRegion> : card}
                  </Reveal>
                );
              })}
            </div>
          )}

          {(page > 1 || hasMore) && (
            <nav className="mt-14 flex items-center justify-between">
              {page > 1 ? (
                <Link
                  href={`${base}/vijesti?str=${page - 1}${filter ? `&odjel=${filter}` : ''}`}
                  className="text-sm font-bold text-[var(--accent)]"
                >
                  ← {page - 1}
                </Link>
              ) : (
                <span />
              )}
              <span className="text-sm text-[var(--ink-muted)]">{page}</span>
              {hasMore ? (
                <Link
                  href={`${base}/vijesti?str=${page + 1}${filter ? `&odjel=${filter}` : ''}`}
                  className="text-sm font-bold text-[var(--accent)]"
                >
                  {page + 1} →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </Container>
      </Band>
    </>
  );
}
