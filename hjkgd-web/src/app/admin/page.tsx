import Link from 'next/link';
import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { DIVISIONS, DIVISION_SLUGS } from '@/config/divisions';
import { pick } from '@/lib/i18n';
import { divisionUrl } from '@/lib/urls';
import { listPosts, listPages, listMedia, listSections, countPosts } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  if (!(await currentUser())) redirect('/admin/login');

  const recent = listPosts({ limit: 6 });
  const pages = listPages();
  const media = listMedia(1000);
  const sections = listSections();

  const stats = [
    { label: 'Objava ukupno', value: countPosts(), href: '/admin/posts' },
    { label: 'Objavljeno', value: countPosts({ status: 'published' }), href: '/admin/posts' },
    { label: 'Stranica', value: pages.length, href: '/admin/pages' },
    { label: 'Datoteka', value: media.length, href: '/admin/media' },
  ];

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-2xl font-extrabold tracking-tight">Pregled</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Sadržaj je podijeljen na dva odjela. Svaka objava i stranica pripada jednom od njih.
        </p>
      </header>

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="rounded-xl border border-[var(--line)] bg-white p-5 transition-colors hover:border-[var(--accent)]"
          >
            <p className="text-3xl font-extrabold tracking-tight">{s.value}</p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        {DIVISION_SLUGS.map((slug) => {
          const d = DIVISIONS[slug];
          return (
            <div
              key={slug}
              className="rounded-xl border border-[var(--line)] bg-white p-5"
              style={{ borderTop: `3px solid ${d.accent.accent}` }}
            >
              <p className="text-sm font-extrabold">{pick(d.fullName, 'hr')}</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {countPosts({ division: slug })} objava ·{' '}
                {pages.filter((p) => p.division === slug).length} stranica ·{' '}
                {sections.filter((s) => s.division === slug).length} sekcija
              </p>
              <div className="mt-4 flex gap-4 text-xs font-bold">
                <Link href={`/admin/posts/new?division=${slug}`} className="text-[var(--accent)]">
                  + Nova objava
                </Link>
                <Link href={divisionUrl(slug)} target="_blank" className="text-[var(--ink-muted)]">
                  ↗ Pogledaj
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-extrabold">Zadnje objave</h2>
          <Link href="/admin/posts" className="text-xs font-bold text-[var(--accent)]">
            Sve objave →
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
          {recent.length === 0 ? (
            <p className="p-6 text-sm text-[var(--ink-muted)]">
              Još nema objava.{' '}
              <Link href="/admin/posts/new" className="font-bold text-[var(--accent)]">
                Dodajte prvu.
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {recent.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/admin/posts/${p.id}`}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-[var(--bg-alt)]"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        p.status === 'published' ? 'bg-green-500' : 'bg-amber-400'
                      }`}
                      title={p.status}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {pick(p.title, 'hr') || p.slug}
                    </span>
                    <span className="shrink-0 text-xs text-[var(--ink-muted)]">{p.division}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
