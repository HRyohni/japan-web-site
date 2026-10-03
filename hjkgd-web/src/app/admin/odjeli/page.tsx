import Link from 'next/link';
import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { listSections } from '@/lib/repo';
import { divisionOptions, mediaOptions } from '@/lib/adminHelpers';
import { SectionForm, DeleteSectionForm } from '@/components/admin/SectionForm';
import { pick } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default async function SectionsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; edit?: string; nova?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { saved, deleted, edit, nova } = await searchParams;

  const sections = listSections();
  const editing = edit ? sections.find((s) => String(s.id) === edit) : null;
  const creating = nova === '1' && !editing;

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Odjeli</h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Radni odjeli društva. Svaki pripada gospodarstvu ili kulturi i ima svoju stranicu.
          </p>
        </div>
        {!editing && !creating ? (
          <Link
            href="/admin/odjeli?nova=1"
            className="rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white"
          >
            + Novi odjel
          </Link>
        ) : null}
      </header>

      {saved ? (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">
          Spremljeno.
        </p>
      ) : null}
      {deleted ? (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">
          Odjel je obrisan.
        </p>
      ) : null}

      {editing ? (
        <>
          {/* Izvan SectionForma: forma se ne smije ugnijezditi u formu. */}
          <DeleteSectionForm id={editing.id} />
          <SectionForm
            media={mediaOptions()}
            divisions={divisionOptions()}
            initial={{
              id: editing.id,
              slug: editing.slug,
              division: editing.division,
              status: editing.status,
              name: editing.name,
              lead: editing.lead,
              leadRole: editing.leadRole,
              body: editing.body,
              orderIndex: editing.orderIndex,
            }}
          />
        </>
      ) : creating ? (
        <SectionForm
          media={mediaOptions()}
          divisions={divisionOptions()}
          initial={{
            id: 0,
            slug: '',
            division: 'kulturno',
            status: 'draft',
            name: {},
            lead: '',
            leadRole: {},
            body: {},
            orderIndex: 0,
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
          <ul className="divide-y divide-[var(--line)]">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`/admin/odjeli?edit=${s.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-[var(--bg-alt)]"
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      s.status === 'published' ? 'bg-green-500' : 'bg-amber-400'
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">
                      {pick(s.name, 'hr')}
                    </span>
                    <span className="block truncate text-xs text-[var(--ink-muted)]">
                      {s.lead || '—'}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-[var(--ink-muted)]">{s.division}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
