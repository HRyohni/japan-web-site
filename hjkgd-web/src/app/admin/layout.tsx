import Link from 'next/link';
import type { Metadata } from 'next';

import { currentUser } from '@/lib/auth';
import { logoutAction } from './actions';
import '../globals.css';

export const metadata: Metadata = {
  title: 'HJKGD · CMS',
  robots: { index: false, follow: false },
};

const NAV = [
  { href: '/admin', label: 'Pregled', exact: true },
  { href: '/admin/posts', label: 'Vijesti i objave' },
  { href: '/admin/pages', label: 'Stranice' },
  { href: '/admin/sekcije', label: 'Sekcije' },
  { href: '/admin/publikacije', label: 'Bilteni' },
  { href: '/admin/media', label: 'Medijateka' },
  { href: '/admin/linkovi', label: 'Linkovi' },
  { href: '/admin/postavke', label: 'Postavke' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();

  // The login screen renders its own chrome.
  if (!user) {
    return <div className="admin-shell min-h-screen bg-[var(--bg)]">{children}</div>;
  }

  return (
    <div className="admin-shell min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--line)] bg-white lg:flex">
          <div>
            <div className="border-b border-[var(--line)] px-6 py-5">
              <p className="text-sm font-extrabold tracking-tight">HJKGD</p>
              <p className="text-xs text-[var(--ink-muted)]">Uređivanje sadržaja</p>
            </div>
            <nav className="p-3">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-alt)]"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="border-t border-[var(--line)] p-4">
            <Link
              href="/hr"
              target="_blank"
              className="mb-3 block text-xs font-bold text-[var(--accent)]"
            >
              ↗ Otvori stranicu
            </Link>
            <p className="truncate text-xs text-[var(--ink-muted)]">{user.email}</p>
            <form action={logoutAction}>
              <button
                type="submit"
                className="mt-2 text-xs font-bold text-[var(--ink-muted)] underline underline-offset-4 hover:text-[var(--ink)]"
              >
                Odjava
              </button>
            </form>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Mobile nav */}
          <div className="flex gap-1 overflow-x-auto border-b border-[var(--line)] bg-white px-3 py-2 lg:hidden">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
