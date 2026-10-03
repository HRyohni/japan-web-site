import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { Band, Container, Eyebrow, ArrowLink } from '@/components/ui/primitives';
import { Reveal } from '@/components/site/motion';
import { AccentRegion } from '@/components/site/DivisionTheme';
import { getDivision } from '@/config/divisions';
import { isLocale, pick, t, type Locale } from '@/lib/i18n';
import { renderMarkdown, excerptFrom } from '@/lib/markdown';
import { getSection } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const l: Locale = isLocale(locale) ? locale : 'hr';
  const section = getSection(slug);
  if (!section) return {};
  return { title: pick(section.name, l), description: excerptFrom(pick(section.body, l)) };
}

/** One of the society's working departments. It inherits its domain's accent. */
export default async function SectionDetail({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;

  const section = getSection(slug);
  if (!section || section.status !== 'published') notFound();

  const base = `/${locale}`;
  const division = getDivision(section.division);

  const body = (
    <>
      <Band tone="plain" className="border-b border-[var(--line)]">
        <Container size="narrow" className="py-14 md:py-20">
          <ArrowLink href={division ? `${base}/${division.path}` : base}>
            {t('common.back', locale)}
          </ArrowLink>
          <Reveal>
            <Eyebrow className="mb-4 mt-9">
              {division ? pick(division.name, locale) : 'Odjel'}
            </Eyebrow>
            <h1 className="display text-[clamp(1.9rem,4.2vw,3rem)]">
              {pick(section.name, locale)}
            </h1>
            {section.lead ? (
              <p className="mt-6 text-[var(--ink-muted)]">
                <span className="font-bold text-[var(--accent)]">{section.lead}</span>
                {pick(section.leadRole, locale) ? <> · {pick(section.leadRole, locale)}</> : null}
              </p>
            ) : null}
          </Reveal>
        </Container>
      </Band>

      <Band tone="plain">
        <Container size="narrow" className="py-14 md:py-20">
          <Reveal>
            <div
              className="prose-hjkgd"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(pick(section.body, locale)) }}
            />
          </Reveal>
        </Container>
      </Band>
    </>
  );

  return division ? <AccentRegion division={division}>{body}</AccentRegion> : body;
}
