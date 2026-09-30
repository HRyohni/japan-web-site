'use client';

import { useActionState } from 'react';
import { loginAction } from '@/app/admin/actions';

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null as { error?: string } | null);

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-[var(--line)] bg-white p-7 shadow-sm"
    >
      <div>
        <label className="field-label mb-1.5 block" htmlFor="email">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="input"
        />
      </div>

      <div>
        <label className="field-label mb-1.5 block" htmlFor="password">
          Lozinka
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
        />
      </div>

      {state?.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? 'Prijava…' : 'Prijavi se'}
      </button>
    </form>
  );
}
