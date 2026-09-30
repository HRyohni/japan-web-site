import { redirect } from 'next/navigation';

import { currentUser } from '@/lib/auth';
import { getSetting } from '@/lib/repo';
import { saveSettingsAction } from '../actions';
import { BLOCK_SCHEMAS } from '@/blocks/schemas';

export const dynamic = 'force-dynamic';

interface ContactSettings {
  name?: string;
  address?: string;
  email?: string;
  phone?: string;
  oib?: string;
  iban?: string;
}

export default async function SettingsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  if (!(await currentUser())) redirect('/admin/login');
  const { saved } = await searchParams;

  const contact = getSetting<ContactSettings>('contact', {});
  const society = getSetting<{ founded?: string }>('society', {});

  return (
    <div>
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Postavke</h1>
        <p className="mt-1 text-sm text-[var(--ink-muted)]">
          Podaci društva koji se prikazuju u podnožju svake stranice.
        </p>
      </header>

      {saved ? (
        <p className="mb-4 rounded-lg bg-green-50 px-4 py-2.5 text-sm text-green-800">
          Spremljeno.
        </p>
      ) : null}

      <form
        action={saveSettingsAction}
        className="grid gap-4 rounded-xl border border-[var(--line)] bg-white p-6 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <label className="field-label mb-1.5 block">Puni naziv društva</label>
          <input name="name" defaultValue={contact.name ?? ''} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label mb-1.5 block">Adresa</label>
          <input name="address" defaultValue={contact.address ?? ''} className="input" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">E-mail</label>
          <input name="email" defaultValue={contact.email ?? ''} className="input" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">Telefon</label>
          <input name="phone" defaultValue={contact.phone ?? ''} className="input" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">Matični broj</label>
          <input name="oib" defaultValue={contact.oib ?? ''} className="input" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">IBAN / račun</label>
          <input name="iban" defaultValue={contact.iban ?? ''} className="input" />
        </div>
        <div>
          <label className="field-label mb-1.5 block">Godina osnutka</label>
          <input name="founded" defaultValue={society.founded ?? '2001'} className="input" />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-bold text-white"
          >
            Spremi
          </button>
        </div>
      </form>

      <section className="mt-10">
        <h2 className="mb-2 text-sm font-extrabold">Dostupni blokovi</h2>
        <p className="mb-4 text-sm text-[var(--ink-muted)]">
          Ovo su gradivni elementi od kojih se slažu stranice. Novi blok dodaje se u{' '}
          <code>src/blocks/schemas.ts</code> i <code>src/blocks/render.tsx</code> — uređivač ga
          pokupi sam.
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {BLOCK_SCHEMAS.map((b) => (
            <div key={b.type} className="rounded-lg border border-[var(--line)] bg-white p-3">
              <p className="text-xs font-extrabold">{b.label}</p>
              <p className="mt-0.5 text-[0.7rem] leading-snug text-[var(--ink-muted)]">
                {b.description}
              </p>
              <code className="mt-1.5 block text-[0.65rem] text-[var(--ink-muted)]">
                {b.type}
              </code>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
