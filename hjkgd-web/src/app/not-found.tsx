import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Stranica nije nađena',
  robots: { index: false, follow: true },
};

/**
 * 404 za adrese izvan jezicnog dijela (npr. /nesto, /admin/nepostojece).
 * Nema zaglavlja ni podnozja jer nije unutar [locale]/layout.tsx, pa nosi
 * vlastite boje — mora izgledati kao ista stranica.
 */
export default function RootNotFound() {
  return (
    <main
      style={{
        // Tokeni se inace postavljaju u SiteShell, do kojeg ovdje ne dolazimo.
        ['--bg' as string]: '#fbfaf9',
        ['--ink' as string]: '#141111',
        ['--ink-muted' as string]: '#7a7270',
        ['--accent' as string]: '#da251c',
        ['--line' as string]: '#ece7e5',
        background: 'var(--bg)',
        color: 'var(--ink)',
      }}
      className="flex min-h-screen items-center"
    >
      <div className="mx-auto w-full max-w-[760px] px-6 py-24">
        <span
          aria-hidden
          className="mb-8 block h-4 w-4 rounded-full"
          style={{ background: 'var(--accent)' }}
        />

        <p
          className="text-[clamp(3.5rem,11vw,7rem)] font-extrabold leading-none tracking-tight"
          style={{ color: 'var(--accent)' }}
          aria-hidden
        >
          404
        </p>

        <h1 className="mt-4 text-[clamp(1.6rem,3.4vw,2.4rem)] font-extrabold tracking-tight">
          Stranica nije nađena
        </h1>

        <p className="mt-5 max-w-lg leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
          Adresa koju ste otvorili ne postoji ili je premještena. Stara stranica društva
          imala je drukčije adrese, pa stari link možda više ne vodi nikamo.
        </p>

        <Link
          href="/hr"
          className="group mt-9 inline-flex min-w-[210px] items-center justify-between gap-6 rounded-full px-7 py-4 text-sm font-bold text-white transition-opacity hover:opacity-90"
          style={{ background: 'var(--accent)' }}
        >
          <span>Natrag na naslovnicu</span>
          <span
            aria-hidden
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/25 transition-transform duration-300 group-hover:translate-x-1"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
          </span>
        </Link>

        {/* Netko tko je dosao sa starog linka treba put dalje, ne samo natrag. */}
        <div className="mt-12 border-t pt-6" style={{ borderColor: 'var(--line)' }}>
          <p
            className="text-xs font-bold uppercase tracking-[0.2em]"
            style={{ color: 'var(--ink-muted)' }}
          >
            Ili pokušajte ovdje
          </p>
          <div className="mt-3 flex flex-wrap gap-x-7 gap-y-2 text-sm font-bold">
            {[
              ['/hr/vijesti', 'Vijesti'],
              ['/hr/gospodarstvo', 'Gospodarstvo'],
              ['/hr/kultura', 'Kultura'],
              ['/hr/kontakt', 'Kontakt'],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
