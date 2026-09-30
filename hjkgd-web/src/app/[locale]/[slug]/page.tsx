import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { RenderBlocks } from '@/blocks/render';
import { AccentRegion } from '@/components/site/DivisionTheme';
import { divisionByPath, DIVISION_SLUGS, DIVISIONS } from '@/config/divisions';
import { isLocale, pick, type Locale } from '@/lib/i18n';
import { getPage } from '@/lib/repo';

export const dynamic = 'force-dynamic';

/**
 * Resolve a URL segment to the page behind it, in three steps:
 *
 *   1. "gospodarstvo" / "kultura" are the domain landing pages.
 *   2. A shared page stored under "site" (about, contact, bulletins).
 *   3. A page owned by one domain but living at the top level, such as
 *      "zdralovi" - it then inherits that domain's accent.
 */
function resolve(slug: string) {
  const byPath = divisionByPath(slug);
  if (byPath) {
    return { page: getPage(byPath.slug, 'index'), division: byPath };
  }

  const shared = getPage('site', slug);
  if (shared) return { page: shared, division: null };

  for (const key of DIVISION_SLUGS) {
    const owned = getPage(key, slug);
    if (owned) return { page: owned, division: DIVISIONS[key] };
  }

  return { page: null, division: null };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const l: Locale = isLocale(locale) ? locale : 'hr';
  const { page } = resolve(slug);
  if (!page) return {};
  return { title: pick(page.title, l), description: pick(page.seo, l) };
}

export default async function SitePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;

  const { page, division } = resolve(slug);
  if (!page || page.status !== 'published') notFound();

  const body = (
    <RenderBlocks
      blocks={page.blocks}
      ctx={{
        locale,
        divisionSlug: division?.slug ?? 'site',
        base: `/${locale}`,
      }}
    />
  );

  // A domain landing page carries that domain's accent throughout.
  return division ? <AccentRegion division={division}>{body}</AccentRegion> : body;
}
