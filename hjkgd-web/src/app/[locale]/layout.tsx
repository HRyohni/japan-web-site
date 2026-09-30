import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { SiteShell } from '@/components/site/DivisionTheme';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';
import { ScrollProgress } from '@/components/site/motion';
import { DIVISIONS } from '@/config/divisions';
import { SITE_NAV, CONTACT_ITEM } from '@/config/nav';
import { isLocale, pick, t, LOCALES, type Locale } from '@/lib/i18n';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: {
    default: 'Hrvatsko-japansko kulturno i gospodarsko društvo',
    template: '%s · HJKGD',
  },
};

/** One shell for the entire public site: one header, one footer, one menu. */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;

  const base = `/${locale}`;
  const nav = SITE_NAV.map((item) => ({
    href: item.href ? `${base}/${item.href}` : base,
    label: pick(item.label, locale),
    dot: item.domain
      ? {
          color: DIVISIONS[item.domain].accent.accent,
          kind: DIVISIONS[item.domain].mark,
        }
      : undefined,
  }));

  return (
    <SiteShell>
      <ScrollProgress />
      <Header
        home={base}
        nav={nav}
        locale={locale}
        contact={{
          href: `${base}/${CONTACT_ITEM.href}`,
          label: pick(CONTACT_ITEM.label, locale),
        }}
        labels={{ menu: t('nav.menu', locale), close: t('nav.close', locale) }}
      />
      <main className="flex-1">{children}</main>
      <Footer locale={locale} />
    </SiteShell>
  );
}
