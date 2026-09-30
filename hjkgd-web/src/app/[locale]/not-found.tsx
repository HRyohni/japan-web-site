import type { Metadata } from 'next';
import { NotFoundContent } from '@/components/site/NotFound';

export const metadata: Metadata = {
  title: 'Stranica nije nađena',
  robots: { index: false, follow: true },
};

/**
 * 404 unutar jezicnog dijela stranice — prikazuje se sa zaglavljem,
 * navigacijom i podnozjem, jer ga omata [locale]/layout.tsx.
 */
export default function LocaleNotFound() {
  return <NotFoundContent />;
}
