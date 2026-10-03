import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { SiteShell } from '@/components/site/DivisionTheme';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';
import { ScrollProgress } from '@/components/site/motion';
import { buildNav, contactNavItem } from '@/lib/nav';
import { isLocale, t, LOCALES, type Locale } from '@/lib/i18n';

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
  // Izbornik se gradi iz baze, pa nova zajednicka stranica dodje sama.
  const nav = buildNav(locale);

  return (
    <SiteShell>
      <ScrollProgress />
      <Header
        home={base}
        nav={nav}
        locale={locale}
        contact={contactNavItem(locale)}
        labels={{ menu: t('nav.menu', locale), close: t('nav.close', locale) }}
      />
      <main className="flex-1">{children}</main>
      <Footer locale={locale} />
    </SiteShell>
  );
}
