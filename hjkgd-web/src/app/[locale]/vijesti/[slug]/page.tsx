import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { Band, Container, Eyebrow, ArrowLink } from '@/components/ui/primitives';
import { Reveal } from '@/components/site/motion';
import { AccentRegion } from '@/components/site/DivisionTheme';
import { getDivision } from '@/config/divisions';
import { isLocale, pick, t, formatDate, type Locale } from '@/lib/i18n';
import { renderMarkdown, excerptFrom } from '@/lib/markdown';
import { getPostBySlug, listPosts } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const l: Locale = isLocale(locale) ? locale : 'hr';
  const post = getPostBySlug(slug);
  if (!post) return {};
  return {
    title: pick(post.title, l),
    description: pick(post.excerpt, l) || excerptFrom(pick(post.body, l)),
  };
}

export default async function NewsDetail({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;

  const post = getPostBySlug(slug);
  if (!post || post.status !== 'published') notFound();

  const base = `/${locale}`;
  const division = getDivision(post.division === 'both' ? 'kulturno' : post.division);
  const related = listPosts({
    division: post.division === 'both' ? undefined : post.division,
    status: 'published',
    limit: 4,
  }).filter((p) => p.id !== post.id);

  const body = (
    <>
      <Band tone="plain" className="border-b border-[var(--line)]">
        <Container size="narrow" className="py-14 md:py-20">
          <ArrowLink href={`${base}/vijesti`}>{t('common.allNews', locale)}</ArrowLink>

          <Reveal>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Eyebrow>{post.publishedAt ? formatDate(post.publishedAt, locale) : ''}</Eyebrow>
              {division ? (
                <Link
                  href={`${base}/${division.path}`}
                  className="text-xs font-bold uppercase tracking-widest text-[var(--ink-muted)] transition-colors hover:text-[var(--accent)]"
                >
                  {pick(division.name, locale)}
                </Link>
              ) : null}
            </div>

            <h1 className="display mt-4 text-[clamp(1.9rem,4.2vw,3rem)]">
              {pick(post.title, locale)}
            </h1>
            {pick(post.excerpt, locale) ? (
              <p className="mt-6 text-lg leading-relaxed text-[var(--ink-muted)]">
                {pick(post.excerpt, locale)}
              </p>
            ) : null}
          </Reveal>
        </Container>
      </Band>

      {post.cover ? (
        <Container className="pt-12">
          <Reveal variant="scale">
            <div className="overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.cover.url}
                alt={pick(post.cover.alt, locale)}
                className="w-full object-cover"
              />
            </div>
          </Reveal>
        </Container>
      ) : null}

      <Band tone="plain">
        <Container size="narrow" className="py-14 md:py-20">
          <Reveal>
            <div
              className="prose-hjkgd"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(pick(post.body, locale)) }}
            />
          </Reveal>
        </Container>
      </Band>

      {related.length ? (
        <Band tone="alt">
          <Container className="py-16 md:py-20">
            <h2 className="display mb-8 text-xl md:text-2xl">{t('news.latest', locale)}</h2>
            <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {related.slice(0, 3).map((p, i) => (
                <Reveal key={p.id} as="li" delay={i * 80}>
                  <Link
                    href={`${base}/vijesti/${p.slug}`}
                    className="group flex flex-col gap-1.5 py-5 sm:flex-row sm:items-baseline sm:gap-8"
                  >
                    <time className="shrink-0 text-sm font-bold text-[var(--accent)] sm:w-40">
                      {p.publishedAt ? formatDate(p.publishedAt, locale) : ''}
                    </time>
                    <span className="font-bold transition-colors group-hover:text-[var(--accent)]">
                      {pick(p.title, locale)}
                    </span>
                  </Link>
                </Reveal>
              ))}
            </ul>
          </Container>
        </Band>
      ) : null}
    </>
  );

  return division ? <AccentRegion division={division}>{body}</AccentRegion> : body;
}
