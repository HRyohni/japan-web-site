import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { listAllPublications } from '@/lib/repo';
import { pick } from '@/lib/i18n';
import { linkOptions } from '@/lib/adminHelpers';
import { LinkPickerInput } from '@/components/admin/FieldInput';
import { savePublicationAction, deletePublicationAction } from '../actions';

export const dynamic = 'force-dynamic';

/** Bilteni - the society's yearly bulletins, each a PDF link. */
export default async function PublicationsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { saved, deleted } = await searchParams;
  const pubs = listAllPublications();
  const targets = linkOptions();

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Bilteni</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Godišnje publikacije. Prenesite PDF u medijateku, pa ga ovdje odaberite s popisa.
        </p>
      </header>

      {saved ? <Flash>Spremljeno.</Flash> : null}
      {deleted ? <Flash>Obrisano.</Flash> : null}

      <form
        action={savePublicationAction}
        className="mb-8 grid gap-4 rounded-xl border border-[var(--line)] bg-white p-6 sm:grid-cols-2"
      >
        <p className="text-sm font-extrabold sm:col-span-2">Novi bilten</p>
        <div>
          <label className="field-label mb-1.5 block">Godina</label>
          <input name="year" type="number" className="input" placeholder="2025" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">Naziv (hr)</label>
          <input name="title.hr" className="input" placeholder="Bilten 2025" />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label mb-1.5 block">PDF</label>
          <LinkPickerInput name="fileUrl" targets={targets} />
        </div>
        <div>
          <label className="field-label mb-1.5 block">Status</label>
          <select name="status" defaultValue="published" className="input">
            <option value="published">Objavljeno</option>
            <option value="draft">Skica</option>
          </select>
        </div>
        <div>
          <label className="field-label mb-1.5 block">Redoslijed</label>
          <input name="orderIndex" type="number" defaultValue={0} className="input" />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-white"
          >
            Dodaj
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-white">
        {pubs.length === 0 ? (
          <p className="p-5 text-sm text-[var(--ink-muted)]">Nema biltena.</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {pubs.map((p) => (
              <li key={p.id} className="flex items-center gap-4 px-5 py-3">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    p.status === 'published' ? 'bg-green-500' : 'bg-amber-400'
                  }`}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{pick(p.title, 'hr')}</span>
                  <span className="block truncate text-xs text-[var(--ink-muted)]">
                    {p.fileUrl || 'bez datoteke'}
                  </span>
                </span>
                {p.fileUrl ? (
                  <a
                    href={p.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-xs font-bold text-[var(--accent)]"
                  >
                    Otvori
                  </a>
                ) : null}
                <form action={deletePublicationAction} className="shrink-0">
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="text-xs font-bold text-red-600">
                    Obriši
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Flash({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">{children}</p>
  );
}
