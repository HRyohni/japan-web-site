import Link from 'next/link';
import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { DIVISIONS } from '@/config/divisions';
import { pick, formatDate } from '@/lib/i18n';
import { listPosts } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export default async function PostsList({
  searchParams,
}: {
  searchParams: Promise<{ division?: string; saved?: string; deleted?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { division, saved, deleted } = await searchParams;

  const posts = listPosts({ division: division || undefined });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Vijesti i objave</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {posts.length} {posts.length === 1 ? 'objava' : 'objava'}
          </p>
        </div>
        <Link
          href="/admin/posts/new"
          className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white"
        >
          + Nova objava
        </Link>
      </header>

      {saved ? <Flash>Spremljeno.</Flash> : null}
      {deleted ? <Flash>Objava je obrisana.</Flash> : null}

      <nav className="mb-4 flex gap-2 text-xs font-bold">
        <FilterTab href="/admin/posts" active={!division}>
          Sve
        </FilterTab>
        {Object.values(DIVISIONS).map((d) => (
          <FilterTab
            key={d.slug}
            href={`/admin/posts?division=${d.slug}`}
            active={division === d.slug}
          >
            {pick(d.name, 'hr')}
          </FilterTab>
        ))}
      </nav>

      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
        {posts.length === 0 ? (
          <p className="p-6 text-sm text-[var(--ink-muted)]">Nema objava u ovom filtru.</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {posts.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/admin/posts/${p.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-[var(--bg-alt)]"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      p.status === 'published' ? 'bg-green-500' : 'bg-amber-400'
                    }`}
                    title={p.status === 'published' ? 'Objavljeno' : 'Skica'}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">
                      {pick(p.title, 'hr') || p.slug}
                    </span>
                    <span className="block truncate text-xs text-[var(--ink-muted)]">
                      /{p.slug}
                    </span>
                  </span>
                  <span className="hidden shrink-0 text-xs text-[var(--ink-muted)] sm:block">
                    {p.publishedAt ? formatDate(p.publishedAt, 'hr') : '—'}
                  </span>
                  <span
                    className="shrink-0 rounded px-2 py-0.5 text-[0.65rem] font-bold"
                    style={{
                      background:
                        DIVISIONS[p.division === 'gospodarsko' ? 'gospodarsko' : 'kulturno']
                          .accent.accent + '1a',
                    }}
                  >
                    {p.division}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function FilterTab({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={
        active
          ? 'rounded-full bg-[#141111] px-4 py-2 text-white shadow-sm'
          : 'rounded-full border border-[var(--line)] bg-white px-4 py-2 text-[var(--ink-muted)] transition-colors hover:border-[#141111] hover:text-[#141111]'
      }
    >
      {children}
    </Link>
  );
}

function Flash({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">{children}</p>
  );
}
