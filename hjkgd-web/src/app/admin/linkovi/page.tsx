import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { listLinks } from '@/lib/repo';
import { pick } from '@/lib/i18n';
import { linkOptions } from '@/lib/adminHelpers';
import { LinkPickerInput } from '@/components/admin/FieldInput';
import { saveLinkAction, deleteLinkAction } from '../actions';

export const dynamic = 'force-dynamic';

/** Useful links: embassies, ministries, partner societies. */
export default async function LinksAdmin({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { saved, deleted } = await searchParams;
  const links = listLinks();
  const targets = linkOptions();

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Linkovi</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Grupa <code>footer</code> prikazuje se u podnožju stranice.
        </p>
      </header>

      {saved ? <Flash>Spremljeno.</Flash> : null}
      {deleted ? <Flash>Obrisano.</Flash> : null}

      <form
        action={saveLinkAction}
        className="mb-8 grid gap-4 rounded-xl border border-[var(--line)] bg-white p-6 sm:grid-cols-2"
      >
        <p className="text-sm font-extrabold sm:col-span-2">Novi link</p>
        <div>
          <label className="field-label mb-1.5 block">Naziv (hr)</label>
          <input name="title.hr" className="input" required />
        </div>
        <div>
          <label className="field-label mb-1.5 block">Grupa</label>
          <select name="group" defaultValue="footer" className="input">
            <option value="footer">footer</option>
            <option value="kontakt">kontakt</option>
            <option value="general">general</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="field-label mb-1.5 block">Web adresa</label>
          {/* Veleposlanstva i ministarstva su vanjske adrese, pa ce tu najcesce
              ici rucni unos; popis sluzi za linkove na vlastitu stranicu. */}
          <LinkPickerInput name="url" targets={targets} />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label mb-1.5 block">Adresa</label>
          <input name="address" className="input" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">Telefon</label>
          <input name="phone" className="input" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">Faks</label>
          <input name="fax" className="input" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">E-mail</label>
          <input name="email" className="input" />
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
        {links.length === 0 ? (
          <p className="p-5 text-sm text-[var(--ink-muted)]">Nema linkova.</p>
        ) : (
          <ul className="divide-y divide-[var(--line)]">
            {links.map((l) => (
              <li key={l.id} className="flex items-center gap-4 px-5 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{pick(l.title, 'hr')}</span>
                  <span className="block truncate text-xs text-[var(--ink-muted)]">
                    {l.url || l.address || l.email}
                  </span>
                </span>
                <span className="shrink-0 rounded bg-[var(--bg-alt)] px-2 py-0.5 text-[0.65rem] font-bold">
                  {l.group}
                </span>
                <form action={deleteLinkAction} className="shrink-0">
                  <input type="hidden" name="id" value={l.id} />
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
