import Link from 'next/link';
import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { DIVISIONS, DIVISION_SLUGS } from '@/config/divisions';
import { pick } from '@/lib/i18n';
import { listPages } from '@/lib/repo';
import { pageUrl } from '@/lib/urls';

export const dynamic = 'force-dynamic';

/**
 * Skupine na popisu. "site" su zajedničke stranice — naslovnica, O društvu,
 * Kontakt, Bilteni. Bez nje bi bile nevidljive u CMS-u, jer nisu ni u jednom
 * drustvu, pa se ne bi mogle urediti.
 */
const GROUPS: { key: string; label: string; colour: string }[] = [
  { key: 'site', label: 'Cijela stranica (zajedničko)', colour: '#141111' },
  ...DIVISION_SLUGS.map((slug) => ({
    key: slug,
    label: pick(DIVISIONS[slug].fullName, 'hr'),
    colour: DIVISIONS[slug].accent.accent,
  })),
];

export default async function PagesList({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { saved, deleted } = await searchParams;
  const pages = listPages();

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Stranice</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Svaka stranica slaže se od blokova. Naslovnica društva ima slug <code>index</code>.
          </p>
        </div>
        <Link
          href="/admin/pages/new"
          className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white"
        >
          + Nova stranica
        </Link>
      </header>

      {saved ? (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">
          Spremljeno.
        </p>
      ) : null}
      {deleted ? (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">
          Stranica je obrisana.
        </p>
      ) : null}

      <div className="space-y-6">
        {GROUPS.map((group) => {
          const inGroup = pages.filter((p) => p.division === group.key);
          return (
            <section key={group.key}>
              <h2 className="mb-2 text-sm font-extrabold" style={{ color: group.colour }}>
                {group.label}
              </h2>
              <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
                {inGroup.length === 0 ? (
                  <p className="p-5 text-sm text-[var(--ink-muted)]">Nema stranica.</p>
                ) : (
                  <ul className="divide-y divide-[var(--line)]">
                    {inGroup.map((p) => (
                      <li key={p.id}>
                        <Link
                          href={`/admin/pages/${p.id}`}
                          className="flex items-center gap-4 px-5 py-3.5 hover:bg-[var(--bg-alt)]"
                        >
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              p.status === 'published' ? 'bg-green-500' : 'bg-amber-400'
                            }`}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold">
                              {pick(p.title, 'hr') || p.slug}
                            </span>
                            {/* Prava adresa, ista koju racuna i javna strana. */}
                            <span className="block truncate text-xs text-[var(--ink-muted)]">
                              {pageUrl(p.division, p.slug)}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs text-[var(--ink-muted)]">
                            {p.blocks.length} blok{p.blocks.length === 1 ? '' : 'ova'}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
