import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { RenderBlocks } from '@/blocks/render';
import { isLocale, pick, type Locale } from '@/lib/i18n';
import { getPage } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const l: Locale = isLocale(locale) ? locale : 'hr';
  const page = getPage('site', 'index');
  return {
    title: 'Hrvatsko-japansko kulturno i gospodarsko društvo',
    description:
      pick(page?.seo ?? {}, l) ||
      'Društvo koje od 2001. povezuje Hrvatsku i Japan u kulturi, gospodarstvu, znanosti i sportu.',
  };
}

/** The one home page. Both domains live on it, as clearly marked bands. */
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;

  const page = getPage('site', 'index');
  if (!page || page.status !== 'published') {
    return (
      <div className="mx-auto max-w-2xl px-6 py-32 text-center">
        <h1 className="display text-3xl">Hrvatsko-japansko kulturno i gospodarsko društvo</h1>
        <p className="mt-4 text-[var(--ink-muted)]">
          Naslovnica još nije objavljena. Otvorite <code>/admin</code> i objavite stranicu
          &quot;index&quot; u odjelu &quot;Cijela stranica&quot;.
        </p>
      </div>
    );
  }

  return (
    <RenderBlocks
      blocks={page.blocks}
      ctx={{ locale, divisionSlug: 'site', base: `/${locale}` }}
    />
  );
}
