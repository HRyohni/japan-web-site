import Link from 'next/link';
import { Container } from '@/components/ui/primitives';
import { HjkgdMark } from './Motifs';
import { DIVISIONS, DIVISION_SLUGS, accentCssVars } from '@/config/divisions';
import { SITE_NAV, CONTACT_ITEM } from '@/config/nav';
import { pick, t, type Locale } from '@/lib/i18n';
import { listLinks, getSetting } from '@/lib/repo';

interface ContactSettings {
  name?: string;
  address?: string;
  email?: string;
  phone?: string;
  oib?: string;
  iban?: string;
}

export function Footer({ locale }: { locale: Locale }) {
  const contact = getSetting<ContactSettings>('contact', {});
  const usefulLinks = listLinks('footer');
  const year = new Date().getFullYear();
  const base = `/${locale}`;

  return (
    <footer className="bg-[var(--deep)] on-deep">
      <Container size="wide" className="py-16 md:py-20">
        <div className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr] md:gap-10">
          <div>
            <HjkgdMark tone="onDeep" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed opacity-80">
              {contact.name || 'Hrvatsko-japansko kulturno i gospodarsko društvo'}
            </p>
            <address className="mt-5 space-y-1 text-sm not-italic opacity-70">
              {contact.address ? <p>{contact.address}</p> : null}
              {contact.email ? (
                <p>
                  <a className="link-underline" href={`mailto:${contact.email}`}>
                    {contact.email}
                  </a>
                </p>
              ) : null}
              {contact.phone ? <p>{contact.phone}</p> : null}
            </address>
            {contact.oib || contact.iban ? (
              <p className="mt-4 text-xs opacity-50">
                {/* The setting has always been called oib and has always held one; the
                    label said MB, which is a different number entirely. */}
                {contact.oib ? <>OIB: {contact.oib}</> : null}
                {contact.oib && contact.iban ? ' · ' : null}
                {contact.iban ? <>IBAN: {contact.iban}</> : null}
              </p>
            ) : null}
          </div>

          {/* The site's own menu */}
          <nav aria-label="Podnožje">
            <p className="eyebrow mb-5">HJKGD</p>
            <ul className="space-y-2.5 text-sm">
              {[...SITE_NAV, CONTACT_ITEM].map((item) => (
                <li key={item.href}>
                  <Link
                    className="opacity-80 transition-opacity hover:opacity-100"
                    href={item.href ? `${base}/${item.href}` : base}
                  >
                    {pick(item.label, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            {/* Both domains, side by side, each with its own accent dot. */}
            <p className="eyebrow mb-5">{t('nav.divisions', locale)}</p>
            <ul className="space-y-2.5 text-sm">
              {DIVISION_SLUGS.map((slug) => {
                const d = DIVISIONS[slug];
                return (
                  <li key={slug}>
                    <Link
                      href={`${base}/${d.path}`}
                      className="flex items-center gap-2.5 opacity-80 transition-opacity hover:opacity-100"
                    >
                      {/* On the dark footer the deep red disappears, so both
                          marks use the brighter step. */}
                      <span
                        aria-hidden
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={
                          d.mark === 'disc'
                            ? { background: d.accent.accentAlt }
                            : { border: `1.5px solid ${d.accent.accentAlt}` }
                        }
                      />
                      {pick(d.fullName, locale)}
                    </Link>
                  </li>
                );
              })}
            </ul>

            {usefulLinks.length ? (
              <>
                <p className="eyebrow mb-4 mt-9">{t('footer.links', locale)}</p>
                <ul className="space-y-2.5 text-sm">
                  {usefulLinks.map((l) => (
                    <li key={l.id}>
                      <a
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="opacity-80 transition-opacity hover:opacity-100"
                      >
                        {pick(l.title, locale)}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-current/15 pt-7 text-xs opacity-55 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} Hrvatsko-japansko kulturno i gospodarsko društvo.{' '}
            {t('footer.rights', locale)}
          </p>
          <Link href="/admin" className="link-underline">
            {t('nav.admin', locale)}
          </Link>
        </div>
      </Container>
    </footer>
  );
}

/** Wraps a region in one domain's accent, for use outside the main flow. */
export function accentStyle(slug: 'gospodarsko' | 'kulturno') {
  return accentCssVars(DIVISIONS[slug]) as React.CSSProperties;
}
